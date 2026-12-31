package server

import (
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestLLMProxyForwardsOnlyWhatTheProviderNeeds(t *testing.T) {
	var got *http.Request
	var gotBody string
	provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		body, _ := io.ReadAll(r.Body)
		got, gotBody = r, string(body)
		w.Header().Set("Set-Cookie", "provider=1")
	}))
	defer provider.Close()

	proxy := newLLMProxy(Config{LLMURL: provider.URL + "/base/", LLMModel: "configured", LLMAPIKey: "key"})
	request := httptest.NewRequest(http.MethodPost, "/llm/v1/chat/completions?a=1", strings.NewReader(`{"model":"other"}`))
	request.Header.Set("Accept", "text/event-stream")
	request.Header.Set("Authorization", "Bearer caller")
	request.Header.Set("Cookie", "hydrui-session=secret")
	request.Header.Set("X-Forwarded-For", "192.0.2.1")
	response := httptest.NewRecorder()
	proxy.ServeHTTP(response, request)

	require.Equal(t, http.StatusOK, response.Code)
	assert.Equal(t, "/base/v1/chat/completions?a=1", got.URL.String())
	assert.Equal(t, strings.TrimPrefix(provider.URL, "http://"), got.Host)
	assert.JSONEq(t, `{"model":"configured"}`, gotBody)
	assert.Equal(t, "Bearer key", got.Header.Get("Authorization"))
	assert.Equal(t, "application/json", got.Header.Get("Content-Type"))
	assert.Equal(t, "text/event-stream", got.Header.Get("Accept"))
	for _, name := range []string{"Cookie", "X-Forwarded-For", "X-Forwarded-Host", "Forwarded"} {
		assert.Empty(t, got.Header.Values(name), name)
	}
	assert.Empty(t, response.Header().Values("Set-Cookie"))
}
