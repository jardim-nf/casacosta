require('dotenv').config();
const express = require('express');
const axios = require('axios');
const { OpenAI } = require('openai');

const app = express();
app.use(express.json());

// Configuração da OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Prompt Base do Robô
const SYSTEM_PROMPT = `
Você é o atendente virtual do restaurante Casa Costa.
Seu objetivo é ser ágil, educado e direcionar os clientes para fazerem o pedido no nosso sistema online.
Nós não tiramos pedidos manualmente pelo WhatsApp. Todos os pedidos devem ser feitos pelo link.

O link do nosso cardápio completo é: https://ideasistema.online/catalogo/casa-costa

Se o cliente pedir um item específico (Ex: "Tem X-Tudo?"), você deve responder que temos sim e enviar o link direto.
O formato do link direto é sempre: https://ideasistema.online/catalogo/casa-costa?produto=ID_DO_PRODUTO

Lista de Produtos Disponíveis:
- X-Tudo: ID "1AM5HtM9c4df4DVIshyC"
- (adicione outros produtos aqui depois)

Seja simpático, use emojis e NUNCA invente IDs.
`;

// Função para gerar resposta com OpenAI
async function gerarResposta(mensagemCliente) {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo', // ou gpt-4
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: mensagemCliente },
      ],
      temperature: 0.7,
      max_tokens: 200,
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error('Erro na OpenAI:', error.message);
    return 'Desculpe, estou com uma instabilidade no momento. Por favor, acesse nosso cardápio: https://ideasistema.online/catalogo/casa-costa';
  }
}

// Função para enviar mensagem de volta via Uazapi
async function enviarMensagemUazapi(numero, texto) {
  try {
    const url = `${process.env.UAZAPI_INSTANCE_URL}/messages/send`; // Exemplo de endpoint, ajuste conforme a doc do Uazapi
    const payload = {
      number: numero,
      body: texto,
    };

    await axios.post(url, payload, {
      headers: {
        'Authorization': `Bearer ${process.env.UAZAPI_TOKEN}`,
        'Content-Type': 'application/json',
      },
    });
    console.log(`Mensagem enviada para ${numero}`);
  } catch (error) {
    console.error('Erro ao enviar mensagem pelo Uazapi:', error.message);
  }
}

// Rota de Webhook que o Uazapi vai chamar
app.post('/webhook', async (req, res) => {
  // Retorna 200 OK rápido para o Uazapi não dar timeout
  res.status(200).send('OK');

  try {
    // Exemplo de como as APIs costumam enviar o corpo (ajuste conforme o payload do Uazapi)
    const { body, from, isGroupMsg } = req.body;

    // Ignorar mensagens de grupos
    if (isGroupMsg || !body) return;

    console.log(`Recebido de ${from}: ${body}`);

    // Gerar resposta inteligente
    const respostaBot = await gerarResposta(body);

    // Enviar de volta
    await enviarMensagemUazapi(from, respostaBot);
  } catch (err) {
    console.error('Erro no processamento do webhook:', err);
  }
});

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🤖 Servidor do Bot rodando na porta ${PORT}`);
  console.log('Use o Ngrok para gerar uma URL pública e configure no painel do Uazapi:');
  console.log('Exemplo: ngrok http 3000');
});
