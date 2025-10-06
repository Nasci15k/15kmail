const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors'); // Necessário para permitir que seu frontend chame o proxy

const app = express();
const port = process.env.PORT || 3000;
const TEMPMAIL_API_BASE = 'https://api.tempmail.lol/v2';
// Variável de ambiente para a chave de API (necessária para endpoints Premium/Custom)
const API_KEY = process.env.TEMPMAIL_API_KEY; 

// Permite requisições de qualquer origem (seu frontend no Netlify ou onde ele estiver)
app.use(cors()); 
app.use(express.json()); // Middleware para analisar o corpo JSON nas requisições POST

// 1. Endpoint para CRIAR EMAIL (POST /api/create-mail)
app.post('/api/create-mail', async (req, res) => {
    try {
        // Recebe o prefixo opcional do seu frontend
        const { prefix } = req.body;
        
        const apiBody = prefix ? { prefix: prefix } : {};
        
        // Chama a API REAL (isto é feito do servidor Render, sem problemas de CORS)
        const response = await fetch(`${TEMPMAIL_API_BASE}/inbox/create`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(apiBody)
        });

        const data = await response.json();
        
        // Retorna o resultado para o seu frontend
        res.status(response.status).json(data);

    } catch (error) {
        console.error('Erro no proxy de criação de email:', error);
        res.status(500).json({ error: 'Falha interna ao criar caixa de entrada via proxy.' });
    }
});

// 2. Endpoint para VERIFICAR EMAILS (GET /api/check-mail)
app.get('/api/check-mail', async (req, res) => {
    try {
        // Recebe o token como parâmetro de consulta do seu frontend
        const { token } = req.query;

        if (!token) {
            return res.status(400).json({ error: 'Token é obrigatório.' });
        }
        
        // Chama a API REAL
        const response = await fetch(`${TEMPMAIL_API_BASE}/inbox?token=${token}`);

        const data = await response.json();
        
        // Retorna o resultado para o seu frontend
        res.status(response.status).json(data);

    } catch (error) {
        console.error('Erro no proxy de verificação de email:', error);
        res.status(500).json({ error: 'Falha interna ao verificar caixa de entrada via proxy.' });
    }
});

// 🚨 NOVO ENDPOINT DE PROXY PARA REGISTRO DE DOMÍNIO 🚨
// 3. Endpoint para REGISTRAR DOMÍNIO PERSONALIZADO (POST /api/custom-domain)
app.post('/api/custom-domain', async (req, res) => {
    const { domain } = req.body;

    if (!API_KEY) {
        // A API TempMail.lol requer uma chave para endpoints customizados.
        return res.status(500).json({ error: 'Chave de API TempMail não configurada no servidor (TEMPMAIL_API_KEY). Necessária para esta função.' });
    }

    if (!domain) {
        return res.status(400).json({ error: 'O campo "domain" é obrigatório no corpo da requisição.' });
    }

    try {
        // Proxy para POST /v2/custom
        const apiResponse = await fetch(`${TEMPMAIL_API_BASE}/custom`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                // Envia a chave de API do Render para a API do TempMail
                'Authorization': `Bearer ${API_KEY}` 
            },
            body: JSON.stringify({ domain: domain })
        });

        // Repassa o status e o corpo da resposta da API para o front-end
        const data = await apiResponse.json();
        res.status(apiResponse.status).json(data);

    } catch (error) {
        console.error('Erro no proxy ao chamar /v2/custom:', error);
        res.status(500).json({ error: 'Erro interno do servidor ao tentar registrar o domínio.' });
    }
});
// 🚨 FIM DO NOVO ENDPOINT 🚨


// Inicia o servidor
app.listen(port, () => {
  console.log(`Proxy server rodando na porta ${port}`);
});