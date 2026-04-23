require('dotenv').config();
const { OpenAI } = require('openai');
const readline = require('readline');

// Lê a chave do .env
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `
Você é o atendente virtual do restaurante Casa Costa.
Seu objetivo é ser ágil, educado e direcionar os clientes para fazerem o pedido no nosso sistema online.
Nós não tiramos pedidos manualmente pelo WhatsApp. Todos os pedidos devem ser feitos pelo link.

O link do nosso cardápio completo é: https://ideasistema.online/catalogo/casa-costa

Se o cliente pedir um item específico (Ex: "Tem X-Tudo?"), você deve responder que temos sim e enviar o link direto.
O formato do link direto é sempre: https://ideasistema.online/catalogo/casa-costa?produto=ID_DO_PRODUTO

Lista de Produtos Disponíveis:
- X-Tudo: ID "1AM5HtM9c4df4DVIshyC"

Seja simpático, use emojis e NUNCA invente IDs.
`;

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const mensagens = [
  { role: 'system', content: SYSTEM_PROMPT }
];

console.log('🤖 Bot de Teste Iniciado! (Digite "sair" para encerrar)');
console.log('Cliente: Olá!');

function perguntar() {
  rl.question('\nVocê (Cliente): ', async (texto) => {
    if (texto.toLowerCase() === 'sair') {
      rl.close();
      return;
    }

    mensagens.push({ role: 'user', content: texto });

    try {
      console.log('Robô digitando...');
      const response = await openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: mensagens,
        temperature: 0.7,
        max_tokens: 200,
      });

      const respostaBot = response.choices[0].message.content;
      mensagens.push({ role: 'assistant', content: respostaBot });
      console.log(`\n🤖 Robô: ${respostaBot}`);
      
    } catch (err) {
      console.error('\nErro na OpenAI (verifique sua API_KEY no .env):', err.message);
    }

    perguntar();
  });
}

perguntar();
