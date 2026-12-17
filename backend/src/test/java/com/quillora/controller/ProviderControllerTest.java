package com.quillora.controller;

import com.quillora.ai.provider.ProviderCheckResult;
import com.quillora.dto.AiUsageSummaryResponse;
import com.quillora.dto.ProviderStatusResponse;
import com.quillora.service.ProviderStatusService;
import com.quillora.service.SpendGuardService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ProviderController.class)
class ProviderControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProviderStatusService providerStatusService;

    @MockitoBean
    private SpendGuardService spendGuardService;

    @Test
    void returnsProviderStatusesUsageAndTestResultWithoutSecrets() throws Exception {
        when(providerStatusService.listStatuses()).thenReturn(List.of(
                new ProviderStatusResponse("openai", "OpenAI", "AI", true, true, "gpt-4.1-mini", "Configured")
        ));
        when(providerStatusService.testConnection("openai")).thenReturn(
                new ProviderCheckResult("openai", true, 35L, "Connected to OpenAI (gpt-4.1-mini).")
        );
        when(spendGuardService.getTodayUsage()).thenReturn(
                new AiUsageSummaryResponse("2026-12-17", 0.02, 2.00, 1.98, 1, 1200, 800)
        );

        mockMvc.perform(get("/api/ai/providers"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value("openai"))
                .andExpect(jsonPath("$[0].configured").value(true))
                .andExpect(jsonPath("$[0].apiKey").doesNotExist());

        mockMvc.perform(post("/api/ai/providers/openai/test"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));

        mockMvc.perform(get("/api/ai/usage/today"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dailyCapUsd").value(2.0));
    }
}
