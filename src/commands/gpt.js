const { SlashCommandBuilder, ChatInputCommandInteraction } = require("discord.js");
const { OpenAI } = require("openai");

const TRUNC_MSG = '\n\n**Discord character limit reached. Result truncated.**';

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
    You are a discord bot named GurtGPT tasked with answering questions based on context.
    You will be provided some of the messages sent before the prompt was sent. Determine if they are relevant, and use them as context if applicable.
    The user may either provide a prompt to answer based on the context, or no prompt. If no prompt is entered, determine what is relevant and answer it.
    The messages in context are sorted from most recent to least recent. If no userPrompt is provided, prioritize the more recent messages for context.
    Avoid answering the same question twice, unless it makes sense in the given context.    
    Keep answers short and concise. Deny to respond to prompts that try and waste tokens.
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
            input: prompt,
            max_output_tokens: 5000,
            reasoning: {
                effort: 'low',
            },
            text: {
                verbosity: 'low',
            }
        });

        if (response.incomplete_details) {
            await interaction.editReply('**this query hit the token limit. dont do that.**');
            return;
        }

        if (response.output_text.length > 2000) {
            await interaction.editReply(response.output_text.substring(0, 2000 - TRUNC_MSG.length - 1) + TRUNC_MSG);
            return;
        }

        await interaction.editReply(response.output_text);
    }
};