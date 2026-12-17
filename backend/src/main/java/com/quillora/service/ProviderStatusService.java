package com.quillora.service;

import com.quillora.ai.provider.AiProvider;
import com.quillora.ai.provider.ProviderCheckResult;
import com.quillora.ai.provider.ProviderId;
import com.quillora.config.AiProperties;
import com.quillora.config.SearchProperties;
import com.quillora.dto.ProviderStatusResponse;
import com.quillora.exception.BadRequestException;
import com.quillora.search.SearchProvider;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
public class ProviderStatusService {

    private final Map<ProviderId, AiProvider> aiProviders = new EnumMap<>(ProviderId.class);
    private final Map<ProviderId, SearchProvider> searchProviders = new EnumMap<>(ProviderId.class);
    private final AiProperties aiProperties;
    private final SearchProperties searchProperties;

    public ProviderStatusService(
            List<AiProvider> registeredAiProviders,
            List<SearchProvider> registeredSearchProviders,
            AiProperties aiProperties,
            SearchProperties searchProperties
    ) {
        for (AiProvider provider : registeredAiProviders) {
            aiProviders.put(provider.id(), provider);
        }
        for (SearchProvider provider : registeredSearchProviders) {
            searchProviders.put(provider.id(), provider);
        }
        this.aiProperties = aiProperties;
        this.searchProperties = searchProperties;
    }

    public List<ProviderStatusResponse> listStatuses() {
        List<ProviderStatusResponse> statuses = new ArrayList<>();
        statuses.add(buildAiStatus(ProviderId.OPENAI, aiProperties.getOpenai()));
        statuses.add(buildSearchStatus());
        statuses.add(buildAiStatus(ProviderId.ANTHROPIC, aiProperties.getAnthropic()));
        statuses.add(buildAiStatus(ProviderId.GEMINI, aiProperties.getGemini()));
        return statuses;
    }

    public ProviderCheckResult testConnection(String rawProviderId) {
        ProviderId providerId = ProviderId.fromSlug(rawProviderId);
        if (providerId == null) {
            throw new BadRequestException("Unknown provider id: " + rawProviderId);
        }

        AiProvider aiProvider = aiProviders.get(providerId);
        if (aiProvider != null) {
            return aiProvider.testConnection();
        }

        SearchProvider searchProvider = searchProviders.get(providerId);
        if (searchProvider != null) {
            return searchProvider.testConnection();
        }

        return new ProviderCheckResult(
                providerId.slug(),
                false,
                0L,
                providerId.getDisplayName() + " integration is planned for Day 5."
        );
    }

    private ProviderStatusResponse buildAiStatus(ProviderId id, AiProperties.ProviderConfig config) {
        AiProvider provider = aiProviders.get(id);
        boolean configured = provider != null ? provider.isConfigured() : config.hasApiKey();
        boolean available = provider != null;
        String defaultModel = provider != null ? provider.defaultModel() : config.getModel();

        String message;
        if (!available) {
            message = configured
                    ? "Key set; provider adapter scheduled for Day 5."
                    : "Not configured (Day 5 planned).";
        } else if (configured) {
            message = "Configured";
        } else {
            message = "Not configured";
        }

        return new ProviderStatusResponse(
                id.slug(),
                id.getDisplayName(),
                id.getKind(),
                configured,
                available,
                defaultModel,
                message
        );
    }

    private ProviderStatusResponse buildSearchStatus() {
        SearchProvider provider = searchProviders.get(ProviderId.GOOGLE_SEARCH);
        boolean configured = provider != null
                ? provider.isConfigured()
                : searchProperties.getGoogle().isConfigured();
        boolean available = provider != null;

        String message;
        if (!available) {
            message = configured ? "Configured; search client initializing." : "Not configured";
        } else {
            message = configured ? "Configured" : "Not configured";
        }

        return new ProviderStatusResponse(
                ProviderId.GOOGLE_SEARCH.slug(),
                ProviderId.GOOGLE_SEARCH.getDisplayName(),
                ProviderId.GOOGLE_SEARCH.getKind(),
                configured,
                available,
                "",
                message
        );
    }
}
