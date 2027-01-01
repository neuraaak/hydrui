package options

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/hydrui/hydrui/internal/server"

	"golang.org/x/crypto/acme"
	"golang.org/x/crypto/acme/autocert"
)

type Values struct {
	Listen         string
	ListenTLS      string
	ListenInternal string
	Socket         string
	SocketPerms    string
	SocketTLS      string
	SocketInternal string
	TLSCertFile    string
	TLSKeyFile     string
	Secret         string
	HydrusURL      string
	HydrusSecure   bool
	HydrusAPIKey   string
	LLMURL         string
	LLMSecure      bool
	LLMAPIKey      string
	LLMModel       string
	LLMName        string
	HtpasswdFile   string
	UseACME        bool
	ACMEEmail      string
	ACMEURL        string
	ACMEDir        string
	ACMEHostRegex  string
	Secure         bool
	ServerMode     bool
	NoAuth         bool
	NoGUI          bool
	*flag.FlagSet  `json:"-" yaml:"-"`

	envWarnings []string
}

// Set at build time by the container image, where the health check needs this
// listener. A variable in the image would hide the HYDRUI_ one of the user.
var defaultListenInternal string

func NewDefault() *Values {
	return &Values{
		Listen:         ":8080",
		ListenInternal: defaultListenInternal,
		Secure:         true,
		LLMSecure:      true,
		ACMEURL:        acme.LetsEncryptURL,
	}
}

func (v Values) Clone() *Values {
	return &v
}

func (v *Values) ParseFlags(args []string) error {
	// Expand environment variable references in args.
	for i := range args {
		args[i] = expandEnv(args[i])
	}
	set := flag.NewFlagSet(args[0], flag.ContinueOnError)
	v.FlagSet = set
	set.StringVar(&v.Listen, "listen", v.Listen, "Listen address for HTTP")
	set.StringVar(&v.ListenTLS, "listen-tls", v.ListenTLS, "Listen address for HTTPS (TLS)")
	set.StringVar(&v.ListenInternal, "listen-internal", v.ListenInternal, "Internal listen address (metrics/healthcheck/etc.)")
	set.StringVar(&v.Socket, "socket", v.Socket, "Listen on UNIX domain socket for HTTP")
	set.StringVar(&v.SocketPerms, "socket-perms", v.SocketPerms, "Permissions for UNIX domain socket")
	set.StringVar(&v.SocketTLS, "socket-tls", v.SocketTLS, "Listen on UNIX domain socket for HTTPS (TLS)")
	set.StringVar(&v.SocketInternal, "socket-internal", v.SocketInternal, "Internal UNIX domain socket (metrics/healthcheck/etc.)")
	set.StringVar(&v.TLSCertFile, "tls-cert-file", v.TLSCertFile, "TLS certificate file to use for TLS port (full chain, PEM-formatted)")
	set.StringVar(&v.TLSKeyFile, "tls-key-file", v.TLSKeyFile, "TLS private key file to use for TLS port (PEM-formatted)")
	SecretVar(set, &v.Secret, "secret", v.Secret, "secret key for JWT token")
	set.StringVar(&v.HydrusURL, "hydrus-url", v.HydrusURL, "Hydrus URL")
	set.BoolVar(&v.HydrusSecure, "hydrus-secure", v.HydrusSecure, "Enable validating the TLS certificate of the Hydrus server")
	SecretVar(set, &v.HydrusAPIKey, "hydrus-api-key", v.HydrusAPIKey, "Hydrus API key")
	set.StringVar(&v.LLMURL, "llm-url", v.LLMURL, "OpenAI-compatible language model provider URL (server mode only)")
	set.BoolVar(&v.LLMSecure, "llm-secure", v.LLMSecure, "Enable validating the TLS certificate of the language model provider")
	SecretVar(set, &v.LLMAPIKey, "llm-api-key", v.LLMAPIKey, "Language model provider API key")
	set.StringVar(&v.LLMModel, "llm-model", v.LLMModel, "Language model used for server-side model requests")
	set.StringVar(&v.LLMName, "llm-name", v.LLMName, "Display name for the server-configured language model provider")
	set.StringVar(&v.HtpasswdFile, "htpasswd", v.HtpasswdFile, "Path to htpasswd file for authentication")
	set.BoolVar(&v.UseACME, "acme", v.UseACME, "Enable ACME, acquire TLS certificate")
	set.StringVar(&v.ACMEEmail, "acme-email", v.ACMEEmail, "E-mail address to use for ACME account")
	set.StringVar(&v.ACMEURL, "acme-url", v.ACMEURL, "URL to use for ACME endpoint")
	set.StringVar(&v.ACMEDir, "acme-dir", v.ACMEDir, "Directory to store ACME credentials")
	set.StringVar(&v.ACMEHostRegex, "acme-host-match", v.ACMEHostRegex, "RE2-compatible regular expression pattern to match allowed hosts for ACME certs")
	set.BoolVar(&v.Secure, "secure", v.Secure, "Use secure cookies")
	set.BoolVar(&v.ServerMode, "server-mode", v.ServerMode, "Enable or disable server mode; server mode proxies the Hydrus API and provides a login page")
	set.BoolVar(&v.NoAuth, "no-auth", v.NoAuth, "Disables authentication in server mode")
	set.BoolVar(&v.NoGUI, "nogui", v.NoGUI, "Disable the GUI, if GUI support is available")
	return set.Parse(args[1:])
}

const (
	envPrefix = "TUCANA_"

	// Deprecated: prefix of the original project, to be removed in 2.0.
	legacyEnvPrefix = "HYDRUI_"
)

// getEnv returns the value of a TUCANA_ variable. When it is unset or empty,
// getEnv falls back on the deprecated HYDRUI_ variable. Warnings are kept for
// ServerConfig: the health check also reads the environment, every 30 seconds.
func (v *Values) getEnv(name string) (value string, source string) {
	legacyName := legacyEnvPrefix + strings.TrimPrefix(name, envPrefix)
	value, legacyValue := os.Getenv(name), os.Getenv(legacyName)
	switch {
	case value == "" && legacyValue != "":
		v.envWarnings = append(v.envWarnings, legacyName+" is deprecated and will stop working in Tucana 2.0. Use "+name+" instead.")
		return legacyValue, legacyName
	case value != "" && legacyValue != "" && value != legacyValue:
		v.envWarnings = append(v.envWarnings, "Ignoring "+legacyName+", because "+name+" is also set, to a different value.")
	}
	return value, name
}

func (v *Values) stringEnv(p *string, name string) {
	if value, _ := v.getEnv(name); value != "" {
		*p = value
	}
}

func (v *Values) boolEnv(p *bool, name string) {
	if v, name := v.getEnv(name); v != "" {
		v = strings.ToLower(v)
		switch v {
		case "1", "true", "yes":
			*p = true
		case "0", "false", "no":
			*p = false
		default:
			slog.Warn("Ignoring invalid value for boolean env " + name + ": " + v)
		}
	}
}

func (v *Values) ParseEnv() {
	v.envWarnings = nil
	v.stringEnv(&v.Listen, "TUCANA_LISTEN")
	v.stringEnv(&v.ListenTLS, "TUCANA_LISTEN_TLS")
	v.stringEnv(&v.ListenInternal, "TUCANA_LISTEN_INTERNAL")
	v.stringEnv(&v.Socket, "TUCANA_SOCKET")
	v.stringEnv(&v.SocketPerms, "TUCANA_SOCKET_PERMS")
	v.stringEnv(&v.SocketTLS, "TUCANA_SOCKET_TLS")
	v.stringEnv(&v.SocketInternal, "TUCANA_SOCKET_INTERNAL")
	v.stringEnv(&v.TLSCertFile, "TUCANA_TLS_CERT_FILE")
	v.stringEnv(&v.TLSKeyFile, "TUCANA_TLS_KEY_FILE")
	v.stringEnv(&v.Secret, "TUCANA_SECRET")
	v.stringEnv(&v.HydrusURL, "TUCANA_HYDRUS_URL")
	v.boolEnv(&v.HydrusSecure, "TUCANA_HYDRUS_SECURE")
	v.stringEnv(&v.HydrusAPIKey, "TUCANA_HYDRUS_API_KEY")
	v.stringEnv(&v.LLMURL, "TUCANA_LLM_URL")
	v.boolEnv(&v.LLMSecure, "TUCANA_LLM_SECURE")
	v.stringEnv(&v.LLMAPIKey, "TUCANA_LLM_API_KEY")
	v.stringEnv(&v.LLMModel, "TUCANA_LLM_MODEL")
	v.stringEnv(&v.LLMName, "TUCANA_LLM_NAME")
	v.stringEnv(&v.HtpasswdFile, "TUCANA_HTPASSWD")
	v.boolEnv(&v.UseACME, "TUCANA_ACME")
	v.stringEnv(&v.ACMEEmail, "TUCANA_ACME_EMAIL")
	v.stringEnv(&v.ACMEURL, "TUCANA_ACME_URL")
	v.stringEnv(&v.ACMEDir, "TUCANA_ACME_DIR")
	v.stringEnv(&v.ACMEHostRegex, "TUCANA_ACME_HOST_MATCH")
	v.boolEnv(&v.Secure, "TUCANA_SECURE")
	v.boolEnv(&v.ServerMode, "TUCANA_SERVER_MODE")
	v.boolEnv(&v.NoAuth, "TUCANA_NO_AUTH")
	v.boolEnv(&v.NoGUI, "TUCANA_NOGUI")
}

func (v *Values) ServerConfig(ctx context.Context, log *slog.Logger) (server.Config, error) {
	for _, warning := range v.envWarnings {
		log.LogAttrs(ctx, slog.LevelWarn, warning)
	}

	result := server.Config{
		Listen:         v.Listen,
		ListenTLS:      v.ListenTLS,
		ListenInternal: v.ListenInternal,
		Socket:         v.Socket,
		SocketPerms:    v.SocketPerms,
		SocketTLS:      v.SocketTLS,
		TLSCertFile:    v.TLSCertFile,
		TLSKeyFile:     v.TLSKeyFile,
		Secret:         v.Secret,
		HydrusURL:      v.HydrusURL,
		HydrusAPIKey:   v.HydrusAPIKey,
		LLMURL:         strings.TrimRight(strings.TrimSpace(v.LLMURL), "/"),
		LLMSecure:      v.LLMSecure,
		LLMAPIKey:      strings.TrimSpace(v.LLMAPIKey),
		LLMModel:       strings.TrimSpace(v.LLMModel),
		LLMName:        strings.TrimSpace(v.LLMName),
		Secure:         v.Secure,
		ServerMode:     v.ServerMode,
		NoAuth:         v.NoAuth,
	}

	if v.Listen != "" && v.Socket != "" {
		log.Warn("UNIX domain socket listener will be preferred over TCP.")
	}

	if v.ListenTLS != "" && v.SocketTLS != "" {
		log.Warn("UNIX domain socket TLS listener will be preferred over TCP.")
	}

	if v.ListenInternal != "" && v.SocketInternal != "" {
		log.Warn("UNIX domain socket internal listener will be preferred over TCP.")
	}

	if v.ServerMode {
		if v.HydrusURL == "" {
			return server.Config{}, fmt.Errorf("hydrus client URL is required, e.g. http://localhost:45869")
		}

		result.HydrusAPIKey = strings.TrimSpace(result.HydrusAPIKey)

		if v.HydrusAPIKey == "" {
			return server.Config{}, fmt.Errorf("hydrus client API key is required, but not specified")
		}

		llmConfigured := result.LLMURL != "" || result.LLMAPIKey != "" || result.LLMModel != "" || result.LLMName != ""
		if llmConfigured {
			if result.LLMURL == "" {
				return server.Config{}, fmt.Errorf("language model provider URL is required when language model options are configured")
			}
			providerURL, err := url.Parse(result.LLMURL)
			if err != nil || (providerURL.Scheme != "http" && providerURL.Scheme != "https") || providerURL.Host == "" {
				return server.Config{}, fmt.Errorf("invalid language model provider URL %q", result.LLMURL)
			}
			if result.LLMModel == "" {
				return server.Config{}, fmt.Errorf("language model is required when a language model provider URL is configured")
			}
			if result.LLMName == "" {
				result.LLMName = "Server Language Model"
			}
		}

		if v.Secret == "" {
			secretFile, err := getDefaultSecretFile()
			if err != nil {
				log.Error("No secret file specified and could not determine the default location.", slog.Any("error", err))
			} else {
				secret, err := getOrCreateSecret(secretFile)
				if err != nil {
					log.Warn("Could not create or open the JWT secret file.", slog.Any("error", err), slog.String("file", secretFile))
				} else {
					v.Secret = secret
				}
			}
			if v.Secret == "" {
				log.Warn("Could not use a persistant JWT secret. Sessions will not be persisted.")
				v.Secret, err = generateSecret()
				if err != nil {
					return server.Config{}, fmt.Errorf("failed to generate JWT secret: %w", err)
				}
			}
		}

		if v.HtpasswdFile != "" {
			if v.NoAuth {
				return server.Config{}, fmt.Errorf("only one of -htpasswd and -no-auth may be specified")
			}
			file, err := os.Open(v.HtpasswdFile)
			if err != nil {
				return server.Config{}, fmt.Errorf("failed to open htpasswd file: %w", err)
			}
			defer func() {
				if err := file.Close(); err != nil {
					log.LogAttrs(ctx, slog.LevelWarn, "Failed to close file")
				}
			}()
			htpasswd, err := server.LoadHtpasswdFile(file)
			if err != nil {
				return server.Config{}, fmt.Errorf("failed to load htpasswd file: %w", err)
			}
			log.LogAttrs(ctx, slog.LevelInfo, "Loaded users from htpasswd file", slog.Int("users", len(htpasswd.Users)))
			result.HtpasswdFile = htpasswd
		} else if !v.NoAuth {
			log.LogAttrs(ctx, slog.LevelWarn, "No htpasswd file provided, using default credentials admin:admin.")
			result.HtpasswdFile, _ = server.LoadHtpasswdFile(strings.NewReader("admin:$2y$10$0QGYPQwkzu63CRCpOJDOre3YLvXV8U19XnrHr/wEuFvBzVUwbiR0C"))
		} else {
			result.HtpasswdFile = nil
		}
	} else {
		if v.LLMURL != "" || v.LLMAPIKey != "" || v.LLMModel != "" || v.LLMName != "" {
			log.LogAttrs(ctx, slog.LevelWarn, "Language model server options are not used in client-only mode.")
		}

		if v.HydrusURL != "" {
			log.LogAttrs(ctx, slog.LevelWarn, "Hydrus client URL is not used in client-only mode.")
		}

		if v.HydrusAPIKey != "" {
			log.LogAttrs(ctx, slog.LevelWarn, "Hydrus client API key is not used in client-only mode.")
		}

		if v.HtpasswdFile != "" {
			log.LogAttrs(ctx, slog.LevelWarn, "Htpasswd file is not used in client-only mode.")
		}

		if !v.NoAuth {
			log.LogAttrs(ctx, slog.LevelWarn, "No auth mode is not used in client-only mode.")
		}

		if v.Secret != "" {
			log.LogAttrs(ctx, slog.LevelWarn, "Secret file is not used in client-only mode.")
		}

		log.LogAttrs(ctx, slog.LevelInfo, "Note: in client-only mode, the Tucana Client will access the Internet directly.")
		log.LogAttrs(ctx, slog.LevelInfo, "Server-only mode can improve security by managing all external requests.")
		log.LogAttrs(ctx, slog.LevelInfo, "Visit the documentation for more information.")
		log.LogAttrs(ctx, slog.LevelInfo, "https://github.com/neuraaak/tucana/blob/HEAD/docs/self-hosting.md")
	}

	if v.UseACME {
		if v.ListenTLS == "" && v.SocketTLS == "" {
			return server.Config{}, fmt.Errorf("-use-acme is set, but neither -listen-tls nor -socket-tls are set")
		}

		if v.ACMEEmail == "" {
			log.LogAttrs(ctx, slog.LevelWarn, "-use-acme is set, but -acme-email is not specified.")
		}

		if v.ACMEDir == "" {
			cacheDir, err := os.UserCacheDir()
			if err != nil {
				return server.Config{}, fmt.Errorf("-acme-dir is not specified and could not determine user cache dir: %w", err)
			}
			acmeCacheDir := filepath.Join(cacheDir, "acme")
			if err := os.MkdirAll(acmeCacheDir, 0700); err != nil {
				return server.Config{}, fmt.Errorf("-acme-dir is not specified and could not create default cache dir %q: %w", acmeCacheDir, err)
			}
			v.ACMEDir = acmeCacheDir
			log.LogAttrs(ctx, slog.LevelInfo, "Storing ACME credentials in user cache dir.", slog.String("path", v.ACMEDir))
		}

		var hostPolicy autocert.HostPolicy
		if v.ACMEHostRegex == "" {
			log.LogAttrs(ctx, slog.LevelWarn, "-acme-host-match is not set. Malicious clients can cause invalid ACME requests.")
		} else {
			re, err := regexp.Compile(v.ACMEHostRegex)
			if err != nil {
				return server.Config{}, fmt.Errorf("-acme-host-match regexp %q could not be compiled: %w", v.ACMEHostRegex, err)
			}
			hostPolicy = func(ctx context.Context, host string) error {
				if !re.MatchString(host) {
					return errors.New("host not allowed")
				}
				return nil
			}
		}
		result.ACME = &autocert.Manager{
			Prompt:     autocert.AcceptTOS,
			Cache:      autocert.DirCache(v.ACMEDir),
			HostPolicy: hostPolicy,
			Email:      v.ACMEEmail,
		}
	}

	return result, nil
}

func (v *Values) LoadJSON(r io.Reader) error {
	decoder := json.NewDecoder(r)
	decoder.DisallowUnknownFields()
	return decoder.Decode(v)
}

func (v *Values) LoadJSONFile(filename string) (err error) {
	var f *os.File
	f, err = os.Open(filename)
	if err != nil {
		return err
	}
	defer func() {
		if err2 := f.Close(); err2 != nil {
			err = errors.Join(err, err2)
		}
	}()
	return v.LoadJSON(f)
}

func (v *Values) LoadUserConfig() error {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return fmt.Errorf("error getting user configuration directory: %w", err)
	}
	return v.LoadJSONFile(filepath.Join(configDir, "hydrui", "config.json"))
}

func (v *Values) SaveJSON(w io.Writer) error {
	encoder := json.NewEncoder(w)
	encoder.SetIndent("", "\t")
	encoder.SetEscapeHTML(false)
	return encoder.Encode(v)
}

func (v *Values) SaveJSONFile(filename string) (err error) {
	var f *os.File
	f, err = os.Create(filename)
	if err != nil {
		return err
	}
	defer func() {
		if err2 := f.Close(); err2 != nil {
			err = errors.Join(err, err2)
		}
	}()
	return v.SaveJSON(f)
}

func (v *Values) SaveUserConfig() error {
	configDir, err := os.UserConfigDir()
	if err != nil {
		return fmt.Errorf("error getting user configuration directory: %w", err)
	}
	hydruiConfigDir := filepath.Join(configDir, "hydrui")
	if err := os.MkdirAll(hydruiConfigDir, 0755); err != nil {
		return fmt.Errorf("error creating user configuration directory: %w", err)
	}
	return v.SaveJSONFile(filepath.Join(hydruiConfigDir, "config.json"))
}
