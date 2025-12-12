const { query } = require('../database');
const path = require('path');

exports.abrirCrudCliente = (req, res) => {
  console.log('clienteController - Rota /abrirCrudCliente - abrir o crudCliente');
  res.sendFile(path.join(__dirname, '../../frontend/cliente/cliente.html'));
}

exports.listarClientes = async (req, res) => {
  try {
    const result = await query('SELECT * FROM Cliente ORDER BY PessoaCpfPessoa');
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao listar clientes:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.criarCliente = async (req, res) => {
  console.log('REQ.BODY:', req.body);
  try {
    const { cpf } = req.body;

    if (!cpf) {
      return res.status(400).json({
        error: 'CPF é obrigatório'
      });
    }

    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.criarCliente({ cpf });
    } else {
      result = await query(
        'INSERT INTO Cliente (PessoaCpfPessoa) VALUES ($1) RETURNING *',
        [cpf]
      );
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao criar cliente:', error);

    if (error.code === '23505') {
      return res.status(409).json({
        error: 'Este CPF já está cadastrado como cliente'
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

exports.obterCliente = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({ error: 'CPF deve ser válido' });
    }

    const result = await query(
      'SELECT * FROM Cliente WHERE PessoaCpfPessoa = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao obter cliente:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.atualizarCliente = async (req, res) => {
  try {
    const id = req.params.id;
    const { rendaCliente } = req.body;

    const existingPersonResult = await query(
      'SELECT * FROM Cliente WHERE PessoaCpfPessoa = $1',
      [id]
    );

    if (existingPersonResult.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    const currentPerson = existingPersonResult.rows[0];
    const updatedFields = {
      rendaCliente: rendaCliente !== undefined ? rendaCliente : currentPerson.rendacliente
    };

    const updateResult = await query(
      'UPDATE Cliente SET rendaCliente = $1 WHERE PessoaCpfPessoa = $2 RETURNING *',
      [updatedFields.rendaCliente, id]
    );

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error('Erro ao atualizar cliente:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.deletarCliente = async (req, res) => {
  try {
    const id = req.params.id;
    
    const existingPersonResult = await query(
      'SELECT * FROM Cliente WHERE PessoaCpfPessoa = $1',
      [id]
    );

    if (existingPersonResult.rows.length === 0) {
      return res.status(404).json({ error: 'Cliente não encontrado' });
    }

    await query(
      'DELETE FROM Cliente WHERE PessoaCpfPessoa = $1',
      [id]
    );

    res.status(204).send();
  } catch (error) {
    console.error('Erro ao deletar cliente:', error);

    if (error.code === '23503') {
      return res.status(400).json({
        error: 'Não é possível deletar cliente com dependências associadas'
      });
    }

    res.status(500).json({ error: 'Erro interno do servidor' });
  }
}

exports.obterClientePorCpf = async (req, res) => {
  try {
    const cpf = req.params.cpf;

    if (!cpf) {
      return res.status(400).json({ error: "CPF é obrigatório" });
    }

    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.obterClientePorCpf(cpf);
    } else {
      result = await query(
        'SELECT * FROM Cliente WHERE PessoaCpfPessoa = $1',
        [cpf]
      );
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Cliente não encontrado" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao obter cliente por CPF:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};