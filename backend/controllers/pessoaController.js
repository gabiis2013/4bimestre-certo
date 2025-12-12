const { query } = require('../database');
const path = require('path');

exports.abrirCrudPessoa = (req, res) => {
  res.sendFile(path.join(__dirname, '../../frontend/pessoa/pessoa.html'));
}

exports.listarPessoas = async (req, res) => {
  try {
    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.listarPessoas();
    } else {
      result = await query("SELECT * FROM Pessoa ORDER BY cpfPessoa");
    }
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao listar pessoas:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.criarPessoa = async (req, res) => {
  try {
    const { cpf, nome_pessoa, email_pessoa, senha_pessoa } = req.body;

    if (!nome_pessoa || !email_pessoa || !senha_pessoa || !cpf) {
      return res.status(400).json({
        error: 'Nome, email, senha e CPF são obrigatórios'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email_pessoa)) {
      return res.status(400).json({
        error: 'Formato de email inválido'
      });
    }

    let result;
    if (global.useMockData) {
      const emailExiste = await global.mockDatabase.verificarEmailExiste(email_pessoa);
      if (emailExiste.rows.length > 0) {
        return res.status(400).json({
          error: 'Email já está em uso'
        });
      }
      
      result = await global.mockDatabase.criarPessoa({
        cpf, nome_pessoa, email_pessoa, senha_pessoa
      });
    } else {
      // Adicionar dataNascimentoPessoa com valor padrão se não fornecido
      const dataNascimento = req.body.data_nascimento || '2000-01-01';
      
      result = await query(
        'INSERT INTO Pessoa (cpfPessoa, nomePessoa, dataNascimentoPessoa, emailPessoa, senhaPessoa) VALUES ($1, $2, $3, $4, $5) RETURNING *',
        [cpf, nome_pessoa, dataNascimento, email_pessoa, senha_pessoa]
      );
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao criar pessoa:', error);

    if (error.code === '23505' && error.constraint === 'pessoa_emailpessoa_key') {
      return res.status(400).json({
        error: 'Email já está em uso'
      });
    }

    if (error.code === '23505' && error.constraint === 'pessoa_pkey') {
      return res.status(400).json({
        error: 'CPF já está em uso'
      });
    }

    if (error.code === '23502') {
      return res.status(400).json({
        error: 'Dados obrigatórios não fornecidos'
      });
    }

    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.obterPessoa = async (req, res) => {
  try {
    const cpf = req.params.id;

    if (!cpf) {
      return res.status(400).json({ error: 'CPF é obrigatório' });
    }

    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.obterPessoa(cpf);
    } else {
      result = await query(
        'SELECT cpfPessoa as cpf, nomePessoa as nome_pessoa, emailPessoa as email_pessoa, senhaPessoa as senha_pessoa FROM Pessoa WHERE cpfPessoa = $1',
        [cpf]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pessoa não encontrada' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao obter pessoa:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.atualizarPessoa = async (req, res) => {
  try {
    const cpf = req.params.id;
    const { nome_pessoa, email_pessoa, senha_pessoa } = req.body;

    if (email_pessoa) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email_pessoa)) {
        return res.status(400).json({
          error: 'Formato de email inválido'
        });
      }
    }

    const existingPersonResult = await query(
      'SELECT * FROM Pessoa WHERE cpfPessoa = $1',
      [cpf]
    );

    if (existingPersonResult.rows.length === 0) {
      return res.status(404).json({ error: 'Pessoa não encontrada' });
    }

    const currentPerson = existingPersonResult.rows[0];
    const updatedFields = {
      nome_pessoa: nome_pessoa !== undefined ? nome_pessoa : currentPerson.nomepessoa,
      email_pessoa: email_pessoa !== undefined ? email_pessoa : currentPerson.emailpessoa,
      senha_pessoa: senha_pessoa !== undefined ? senha_pessoa : currentPerson.senhapessoa,
    };

    const updateResult = await query(
      'UPDATE Pessoa SET nomePessoa = $1, emailPessoa = $2, senhaPessoa = $3 WHERE cpfPessoa = $4 RETURNING *',
      [updatedFields.nome_pessoa, updatedFields.email_pessoa, updatedFields.senha_pessoa, cpf]
    );

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar pessoa:', error);

    if (error.code === '23505' && error.constraint === 'pessoa_emailpessoa_key') {
      return res.status(400).json({
        error: 'Email já está em uso por outra pessoa'
      });
    }

    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.deletarPessoa = async (req, res) => {
  try {
    const cpf = req.params.id;
    
    const existingPersonResult = await query(
      'SELECT * FROM Pessoa WHERE cpfPessoa = $1',
      [cpf]
    );

    if (existingPersonResult.rows.length === 0) {
      return res.status(404).json({ error: 'Pessoa não encontrada' });
    }

    await query(
      'DELETE FROM Pessoa WHERE cpfPessoa = $1',
      [cpf]
    );

    res.status(204).send();
  } catch (error) {
    console.error('Erro ao deletar pessoa:', error);

    if (error.code === '23503') {
      return res.status(400).json({
        error: 'Não é possível deletar pessoa com dependências associadas'
      });
    }

    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.obterPessoaPorEmail = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({ error: 'Email é obrigatório' });
    }

    const result = await query(
      'SELECT * FROM Pessoa WHERE emailPessoa = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pessoa não encontrada' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao obter pessoa por email:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.atualizarSenha = async (req, res) => {
  try {
    const cpf = req.params.id;
    const { senha_atual, nova_senha } = req.body;

    if (!cpf) {
      return res.status(400).json({ error: 'CPF é obrigatório' });
    }

    if (!senha_atual || !nova_senha) {
      return res.status(400).json({
        error: 'Senha atual e nova senha são obrigatórias'
      });
    }

    const personResult = await query(
      'SELECT * FROM Pessoa WHERE cpfPessoa = $1',
      [cpf]
    );

    if (personResult.rows.length === 0) {
      return res.status(404).json({ error: 'Pessoa não encontrada' });
    }

    const person = personResult.rows[0];

    if (person.senhapessoa !== senha_atual) {
      return res.status(400).json({ error: 'Senha atual incorreta' });
    }

    const updateResult = await query(
      'UPDATE Pessoa SET senhaPessoa = $1 WHERE cpfPessoa = $2 RETURNING cpfPessoa, nomePessoa, emailPessoa',
      [nova_senha, cpf]
    );

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar senha:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
};