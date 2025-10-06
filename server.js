const express = require('express');
// Certifique-se de que a versão de node-fetch que você usa é a correta para seu Node.js (v2.6.1 está no seu package.json)
const fetch = require('node-fetch'); 
const cors = require('cors'); 

const app = express();
const port = process.env.PORT || 3000;
const TEMPMAIL_API_BASE = 'https://api.tempmail.lol/v2';

// 🛑 NOVIDADE: LÊ A CHAVE DE API DA VARIÁVEL DE AMBIENTE DO RENDER
const API_KEY = process.env.TEMPMAIL_API_KEY; 

// Permite requisições de qualquer origem
app.use(cors()); 
app.use(express.json());

// 1. Endpoint para CRIAR EMAIL (POST /api/create-mail)
app.post('/api/create-mail', async (req, res) => {
    try {
        const { prefix } = req.body;
        const apiBody = prefix ? { prefix: prefix } : {};
        
        const response = await fetch(`${TEMPMAIL_API_BASE}/inbox/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(apiBody)
        });

        const data = await response.json();
        res.status(response.status).json(data);

    } catch (error) {
        console.error('Erro no proxy de criação de email:', error);
        res.status(500).json({ error: 'Falha interna ao criar caixa de entrada via proxy.' });
    }
});

// 2. Endpoint para VERIFICAR EMAILS (GET /api/check-mail)
app.get('/api/check-mail', async (req, res) => {
    try {
        const { token } = req.query;

        if (!token) {
            return res.status(400).json({ error: 'Token é obrigatório.' });
        }
        
        const response = await fetch(`${TEMPMAIL_API_BASE}/inbox?token=${token}`);

        const data = await response.json();
        res.status(response.status).json(data);

    } catch (error) {
        console.error('Erro no proxy de verificação de email:', error);
        res.status(500).json({ error: 'Falha interna ao verificar caixa de entrada via proxy.' });
    }
});

// 3. 🚨 ENDPOINT CORRIGIDO PARA DOMÍNIO PERSONALIZADO (POST /api/custom-domain) 🚨
app.post('/api/custom-domain', async (req, res) => {
    const { domain } = req.body;

    // 🛑 CHECAGEM DA CHAVE DE API
    if (!API_KEY) {
        return res.status(500).json({ error: 'Chave de API TempMail não configurada (TEMPMAIL_API_KEY). Necessária para esta função.' });
    }

    if (!domain) {
        return res.status(400).json({ error: 'O campo "domain" é obrigatório no corpo da requisição.' });
    }

    try {
        const apiResponse = await fetch(`${TEMPMAIL_API_BASE}/custom`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // 🛑 ENVIA A CHAVE DE API COMO TOKEN BEARER
                'Authorization': `Bearer ${API_KEY}` 
            },
            body: JSON.stringify({ domain: domain })
        });

        // Repassa o status e o corpo da resposta da API para o front-end
        const data = await apiResponse.json();
        
        // Se a API retornar um erro (ex: 401 Unauthorized), repassamos o erro e o status.
        res.status(apiResponse.status).json(data);

    } catch (error) {
        console.error('Erro no proxy ao chamar /v2/custom:', error);
        res.status(500).json({ error: 'Erro interno do servidor ao tentar registrar o domínio.' });
    }
});


// Inicia o servidor
app.listen(port, () => {
  console.log(`Proxy server rodando na porta ${port}`);
});
