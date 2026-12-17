package com.quillora.service;

import com.quillora.ai.provider.AiProvider;
import com.quillora.ai.provider.ProviderCheckResult;
import com.quillora.ai.provider.ProviderId;
import com.quillora.config.AiProperties;
import com.quillora.config.SearchProperties;
import com.quillora.dto.ProviderStatusResponse;
import com.quillora.exception.BadRequestException;
import com.quillora.search.SearchProvider;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProviderStatusServiceTest {

    @Test
    void listsAllExpectedProvidersWithoutExposingSecrets() {
        AiProvider openAi = mock(AiProvider.class);
        when(openAi.id()).thenReturn(ProviderId.OPENAI);
        when(openAi.isConfigured()).thenReturn(false);
        when(openAi.defaultModel()).thenReturn("gpt-4.1-mini");

        AiProperties aiProperties = new AiProperties();
        aiProperties.getAnthropic().setModel("claude-sonnet-4-20250514");
        aiProperties.getGemini().setModel("gemini-2.5-flash");
        SearchProperties searchProperties = new SearchProperties();

        ProviderStatusService service = new ProviderStatusService(
                List.of(openAi),
                List.of(),
                aiProperties,
                searchProperties
        );

        List<ProviderStatusResponse> statuses = service.listStatuses();
        assertEquals(4, statuses.size());
        assertEquals("openai", statuses.get(0).id());
        assertFalse(statuses.get(0).configured());
        assertTrue(statuses.get(0).available());
        assertEquals("Not configured", statuses.get(0).statusMessage());
        assertEquals("google_search", statuses.get(1).id());
        assertEquals("anthropic", statuses.get(2).id());
        assertFalse(statuses.get(2).available());
        assertEquals("gemini", statuses.get(3).id());
        assertFalse(statuses.get(3).available());
    }

    @Test
    void delegatesConnectionTestAndRejectsUnknownProvider() {
        AiProvider openAi = mock(AiProvider.class);
        when(openAi.id()).thenReturn(ProviderId.OPENAI);
        when(openAi.testConnection()).thenReturn(new ProviderCheckResult("openai", true, 42L, "Connected"));

        SearchProvider googleSearch = mock(SearchProvider.class);
        when(googleSearch.id()).thenReturn(ProviderId.GOOGLE_SEARCH);

        ProviderStatusService service = new ProviderStatusService(
                List.of(openAi),
                List.of(googleSearch),
                new AiProperties(),
                new SearchProperties()
        );

        ProviderCheckResult res = service.testConnection("openai");
        assertTrue(res.ok());
        verify(openAi).testConnection();

        ProviderCheckResult planned = service.testConnection("anthropic");
        assertFalse(planned.ok());
        assertTrue(planned.message().contains("Day 5"));

        assertThrows(BadRequestException.class, () -> service.testConnection("unknown-ai"));
    }
}
