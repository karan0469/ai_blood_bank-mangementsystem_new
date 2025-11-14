class BloodBankChatbot {
    constructor(apiUrl) {
        this.apiUrl = apiUrl;
    }

    // Process user message
    async processMessage(message, userId) {
        try {
            const response = await fetch(`${this.apiUrl}/chat`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message, userId })
            });

            const data = await response.json();
            return data;

        } catch (error) {
            console.error("Chatbot Error:", error);
            return {
                response: "Sorry, I'm having trouble responding right now.",
                intent: "error",
                suggestions: []
            };
        }
    }
}
