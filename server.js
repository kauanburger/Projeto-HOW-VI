const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const conexao = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root",
    database: "db_conservacao"
});

// Testar conexão
conexao.connect((erro) => {
    if (erro) {
        console.error("Erro ao conectar no banco:", erro);
        return;
    }

    console.log("Conectado ao MySQL");
});

// =========================
// LISTAR UNIDADES
// =========================
app.get("/unidades", (req, res) => {

    const sql = `
        SELECT
            uc.cod_unidade,
            uc.nome_unidade,
            uc.dt_criacao_unidade,
            uc.descricao_unidade,
            uc.imagem_unidade,
            i.nome_instituicao,
            GROUP_CONCAT(
                m.nome_municipio
                ORDER BY m.nome_municipio
                SEPARATOR ', '
            ) AS municipios
        FROM unidade_conservacao uc

        INNER JOIN instituicao i
            ON uc.cod_instituicao = i.cod_instituicao

        LEFT JOIN unidade_municipio um
            ON uc.cod_unidade = um.cod_unidade

        LEFT JOIN municipio m
            ON um.cod_municipio = m.cod_municipio

        GROUP BY
            uc.cod_unidade,
            uc.nome_unidade,
            uc.dt_criacao_unidade,
            uc.descricao_unidade,
            uc.imagem_unidade,
            i.nome_instituicao
    `;

    conexao.query(sql, (erro, resultado) => {

        if (erro) {
            console.error(erro);

            return res.status(500).json({
                erro: "Erro ao buscar unidades"
            });
        }

        res.json(resultado);

    });

});

// =========================
// CADASTRAR COMUNICAÇÃO
// =========================
app.post("/comunicacao", (req, res) => {

    const {
        unidade,
        titulo,
        email,
        descricao
    } = req.body;

    if (!unidade || !titulo || !email || !descricao) {
        return res.status(400).json({
            mensagem: "Preencha todos os campos."
        });
    }

    const sql = `
        INSERT INTO comunicacao (
            cod_unidade_conservacao,
            titulo_comunicacao,
            descricao_comunicacao,
            dt_envio_comunicacao,
            email_comunicante,
            status_comunicacao
        )
        VALUES (?, ?, ?, NOW(), ?, ?)
    `;

    conexao.query(
        sql,
        [
            unidade,
            titulo,
            descricao,
            email,
            1
        ],
        (erro) => {

            if (erro) {

                console.error(erro);

                return res.status(500).json({
                    mensagem: "Erro ao salvar comunicação"
                });

            }

            res.json({
                mensagem: "Comunicação enviada com sucesso!"
            });

        }
    );

});

// =========================
// UNIDADE ESPECÍFICA
// =========================
app.get("/unidade/:id", (req, res) => {

    const id = req.params.id;

    const sql = `
        SELECT
            uc.*,
            i.nome_instituicao,
            GROUP_CONCAT(
                m.nome_municipio
                SEPARATOR ', '
            ) AS municipios
        FROM unidade_conservacao uc
        INNER JOIN instituicao i
            ON uc.cod_instituicao = i.cod_instituicao
        LEFT JOIN unidade_municipio um
            ON uc.cod_unidade = um.cod_unidade
        LEFT JOIN municipio m
            ON um.cod_municipio = m.cod_municipio
        WHERE uc.cod_unidade = ?
        GROUP BY uc.cod_unidade
    `;

    conexao.query(sql, [id], (erro, resultado) => {

        if (erro) {
            return res.status(500).json(erro);
        }

        res.json(resultado[0]);

    });

});

// =========================
// LISTAGEM DE COMUNICAÇÕES
// =========================
app.get("/unidade/:id/comunicacoes", (req, res) => {

    const id = req.params.id;

    const sql = `
        SELECT *
        FROM comunicacao
        WHERE cod_unidade_conservacao = ?
        ORDER BY dt_envio_comunicacao DESC
    `;

    conexao.query(sql, [id], (erro, resultado) => {

        if (erro) {
            return res.status(500).json(erro);
        }

        res.json(resultado);

    });

});

// =========================
// INICIAR SERVIDOR
// =========================
app.listen(3000, () => {
    console.log("Servidor rodando na porta 3000");
});