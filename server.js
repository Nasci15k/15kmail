const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors'); // <--- ESSENCIAL

const app = express();
const port = process.env.PORT || 3000;
const TEMPMAIL_API_BASE = 'https://api.tempmail.lol/v2';

// Garante que o CORS seja aplicado *antes* de qualquer rota.
// Isto permite que o seu frontend (Netlify) acesse o seu backend (Render).
app.use(cors()); 

// Middleware para analisar o corpo JSON nas requisições POST
app.use(express.json()); 

// Rota de teste simples
app.get('/', (req, res) => {
    res.send('Proxy do Nasci15k Temp Mail está ativo.');
});

// Endpoint para CRIAR EMAIL (POST /api/create-mail)
app.post('/api/create-mail', async (req, res) => {
    try {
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
        
        // Retorna a resposta da API para o seu frontend
        res.status(response.status).json(data);

    } catch (error) {
        console.error('Erro no proxy de criação de email:', error);
        res.status(500).json({ error: 'Falha interna ao criar caixa de entrada via proxy.' });
    }
});

// Endpoint para VERIFICAR EMAILS (GET /api/check-mail?token=...)
app.get('/api/check-mail', async (req, res) => {
    try {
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

app.listen(port, () => {
  console.log(`Proxy server rodando na porta ${port}`);
});
