require('dotenv').config();
const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const { env } = require('process');
const { readdirSync } = require('fs');
const { join } = require('path');
const { OpenAI } = require('openai');

/*
Client Setup
*/
const client = new Client({ intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages
] });

/*
AI Setup
*/
client.ai = new OpenAI();

/*
Command Handler
*/
client.commands = new Collection();
const commands = [];

const commandDirPath = join(__dirname, 'commands');
const commandFiles = readdirSync(commandDirPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = join(commandDirPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
        client.commands.set(command.data.name, command);
        commands.push(command.data.toJSON());
    } else {
        console.warn(`[WARNING] The command at ${filePath} is missing a required "data" or "execute" property.`);
    }
}

// Construct and prepare an instance of the REST module
const rest = new REST().setToken(env.DISCORD_TOKEN);

// Deploy commands
(async () => {
    try {
        console.log(`Started refreshing ${commands.length} application (/) commands.`);

        // The put method is used to fully refresh all commands in the guild with the current set
        const data = await rest.put(
            Routes.applicationCommands(env.DISCORD_CLIENT_ID),
            { body: commands },
        );

        console.log(`Successfully reloaded ${data.length} application (/) commands.`);
    } catch (error) {
        // And of course, make sure you catch and log any errors!
        console.error(error);
    }
})();

client.on('interactionCreate', async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    
    const cmd = client.commands.get(interaction.commandName);

    if (!cmd) {
        console.error(`No command matching ${interaction.commandName} was found.`);
        return;
    }

    try {
        await cmd.execute(interaction);
    } catch (e) {
        console.error(e);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: 'There was an error while executing this command!', ephemeral: true });
        } else {
            await interaction.reply({ content: 'There was an error while executing this command!', ephemeral: true });
        }
    }
});

/*
Init
*/
client.login(env.DISCORD_TOKEN);