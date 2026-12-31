package options

import (
	"context"
	"io"
	"log/slog"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func serverModeValues() *Values {
	values := NewDefault()
	values.ServerMode = true
	values.NoAuth = true
	values.Secret = "test-secret"
	values.HydrusURL = "http://hydrus.invalid"
	values.HydrusAPIKey = "hydrus-key"
	return values
}

func TestServerConfigIncludesLanguageModelProvider(t *testing.T) {
	t.Parallel()
	values := serverModeValues()
	values.LLMURL = "https://models.example/"
	values.LLMAPIKey = " model-key "
	values.LLMModel = " vision-model "

	config, err := values.ServerConfig(
		context.Background(),
		slog.New(slog.NewTextHandler(io.Discard, nil)),
	)
	require.NoError(t, err)
	assert.Equal(t, "https://models.example", config.LLMURL)
	assert.Equal(t, "model-key", config.LLMAPIKey)
	assert.Equal(t, "vision-model", config.LLMModel)
	assert.Equal(t, "Server Language Model", config.LLMName)
}

func TestServerConfigRequiresModelForLanguageModelProvider(t *testing.T) {
	t.Parallel()
	values := serverModeValues()
	values.LLMURL = "https://models.example"

	_, err := values.ServerConfig(
		context.Background(),
		slog.New(slog.NewTextHandler(io.Discard, nil)),
	)
	assert.EqualError(t, err, "language model is required when a language model provider URL is configured")
}

func parseEnvWarnings(t *testing.T, values *Values) string {
	t.Helper()
	var logs strings.Builder
	values.ParseEnv()
	_, err := values.ServerConfig(context.Background(), slog.New(slog.NewTextHandler(&logs, nil)))
	require.NoError(t, err)
	return logs.String()
}

func TestParseEnvReadsTucanaVariables(t *testing.T) {
	t.Setenv("TUCANA_LISTEN", ":1234")
	t.Setenv("TUCANA_SECURE", "false")

	values := NewDefault()
	logs := parseEnvWarnings(t, values)
	assert.Equal(t, ":1234", values.Listen)
	assert.False(t, values.Secure)
	assert.NotContains(t, logs, "HYDRUI_")
}

func TestParseEnvFallsBackOnDeprecatedVariables(t *testing.T) {
	t.Setenv("TUCANA_LISTEN", "")
	t.Setenv("HYDRUI_LISTEN", ":1234")
	t.Setenv("HYDRUI_SECURE", "false")

	values := NewDefault()
	logs := parseEnvWarnings(t, values)
	assert.Equal(t, ":1234", values.Listen)
	assert.False(t, values.Secure)
	assert.Contains(t, logs, "HYDRUI_LISTEN is deprecated")
	assert.Contains(t, logs, "HYDRUI_SECURE is deprecated")
}

func TestParseEnvPrefersTucanaVariables(t *testing.T) {
	t.Setenv("TUCANA_HYDRUS_API_KEY", "new-key")
	t.Setenv("HYDRUI_HYDRUS_API_KEY", "old-key")

	values := NewDefault()
	logs := parseEnvWarnings(t, values)
	assert.Equal(t, "new-key", values.HydrusAPIKey)
	assert.Contains(t, logs, "Ignoring HYDRUI_HYDRUS_API_KEY")
	assert.NotContains(t, logs, "new-key")
	assert.NotContains(t, logs, "old-key")
}
