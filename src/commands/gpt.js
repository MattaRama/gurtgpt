const { SlashCommandBuilder, ChatInputCommandInteraction } = require("discord.js");
const { OpenAI } = require("openai");

module.exports = {
    data: new SlashCommandBuilder()
        .setName('gpt')
        .setDescription('Yes twin you are a prompt engineer twin')
        .addStringOption(opt => 
            opt.setName('prompt')
                .setDescription('enter your prompt twin')
                .setRequired(false)
        ),
    
    /**
     * @param {ChatInputCommandInteraction} interaction 
     */
    async execute(interaction) {
        await interaction.deferReply();
        const userPrompt = interaction.options.getString('prompt') || 'None';
        

        const messages = await interaction.channel.messages.fetch({
            limit: 10
        });
        
        const formattedMessages = messages.map((msg) => 
`<message>
    <username>${msg.author.username}</username>
    <content>${msg.content}</content>
</message>`
).join('\n');

        const prompt = 
`<prompt>
<instructions>
    You are a discord bot tasked with answering questions based on context.
    You will be provided some of the messages sent before the prompt was sent. Determine if they are relevant, and use them as context if applicable.
    The user may either provide a prompt to answer based on the context, or no prompt. If no prompt is entered, determine what is relevant and answer it.
    The messages in context are sorted by least to most recent in descending order. If no userPrompt is provided, assume the more recent messages contain the information required.
</instructions>
<context>
${formattedMessages}
</context>
<userPrompt>
    ${userPrompt}
</userPrompt>
</prompt>`;

        /** @type {OpenAI} */
        const ai = interaction.client.ai;
        const response = await ai.responses.create({
            model: 'gpt-5-nano',
            input: prompt
        });

        await interaction.editReply(response.output_text);
    }
};