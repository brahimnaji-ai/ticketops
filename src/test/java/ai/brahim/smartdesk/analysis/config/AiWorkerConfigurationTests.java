package ai.brahim.smartdesk.analysis.config;

import org.junit.jupiter.api.Test;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class AiWorkerConfigurationTests {
    @Test
    void resolvesConfiguredGeminiModels() {
        assertEquals(GoogleGenAiChatModel.ChatModel.GEMINI_3_1_FLASH_LITE,
                AiWorkerConfiguration.resolveModel("gemini-3.1-flash-lite"));
        assertEquals(GoogleGenAiChatModel.ChatModel.GEMINI_2_5_FLASH_LIGHT,
                AiWorkerConfiguration.resolveModel("gemini-2.5-flash-lite"));
        assertThrows(IllegalArgumentException.class, () -> AiWorkerConfiguration.resolveModel("unknown"));
    }
}
