const { query } = require("../database");
const path = require("path");

exports.abrirCrudFuncionario = (req, res) => {
  console.log("funcionarioController - Rota /abrirCrudFuncionario - abrir o crudFuncionario");
  res.sendFile(path.join(__dirname, "../../frontend/funcionario/funcionario.html"));
};

exports.listarFuncionarios = async (req, res) => {
  try {
    const result = await query(`
      SELECT 
        f.PessoaCpfPessoa as cpf,
        f.salario,
        f.CargoIdCargo as id_cargo,
        c.nomeCargo as nome_cargo
      FROM Funcionario f
      INNER JOIN Cargo c ON f.CargoIdCargo = c.idCargo
      ORDER BY f.PessoaCpfPessoa
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error("Erro ao listar funcionarios:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

exports.criarFuncionario = async (req, res) => {
  console.log("REQ.BODY:", req.body);
  try {
    const { cpf, salario, id_cargo } = req.body;

    if (!cpf || !salario || !id_cargo) {
      return res.status(400).json({ 
        error: "CPF, salário e cargo são obrigatórios" 
      });
    }

    if (isNaN(salario)) {
      return res.status(400).json({ error: "Salário deve ser um número válido" });
    }

    if (isNaN(id_cargo)) {
      return res.status(400).json({ error: "ID do cargo deve ser um número válido" });
    }

    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.criarFuncionario({
        cpf, salario, id_cargo
      });
    } else {
      result = await query(
        "INSERT INTO Funcionario (PessoaCpfPessoa, salario, CargoIdCargo) VALUES ($1, $2, $3) RETURNING *",
        [cpf, salario, id_cargo]
      );
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao criar funcionario:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        error: "Funcionário já existe para este CPF"
      });
    }

    if (error.code === "23502") {
      return res.status(400).json({
        error: "Dados obrigatórios não fornecidos"
      });
    }

    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

exports.obterFuncionario = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({ error: "CPF deve ser válido" });
    }

    const result = await query(
      "SELECT * FROM Funcionario WHERE PessoaCpfPessoa = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Funcionario não encontrado" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao obter funcionario:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

exports.atualizarFuncionario = async (req, res) => {
  console.log("REQ.BODY:", req.body);
  try {
    const id = req.params.id;
    const { salario, id_cargo } = req.body;

    if (isNaN(salario)) {
      return res.status(400).json({ error: "Salário deve ser número válido" });
    }

    if (isNaN(id_cargo) || id_cargo === null || id_cargo === undefined) {
      return res.status(400).json({ error: "ID do cargo é obrigatório e deve ser um número válido" });
    }

    const existingPersonResult = await query(
      "SELECT * FROM Funcionario WHERE PessoaCpfPessoa = $1",
      [id]
    );

    if (existingPersonResult.rows.length === 0) {
      return res.status(404).json({ error: "Funcionario não encontrado" });
    }

    const currentPerson = existingPersonResult.rows[0];
    const updatedFields = {
      salario: salario !== undefined ? salario : currentPerson.salario,
      id_cargo: id_cargo !== undefined ? id_cargo : currentPerson.cargoidcargo,
    };

    const updateResult = await query(
      `UPDATE Funcionario 
       SET salario = $1, CargoIdCargo = $2 WHERE PessoaCpfPessoa = $3 RETURNING *`,
      [updatedFields.salario, updatedFields.id_cargo, id]
    );

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error("Erro ao atualizar funcionario:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

exports.deletarFuncionario = async (req, res) => {
  try {
    const id = req.params.id;
    
    const existingPersonResult = await query(
      "SELECT * FROM Funcionario WHERE PessoaCpfPessoa = $1",
      [id]
    );

    if (existingPersonResult.rows.length === 0) {
      return res.status(404).json({ error: "Funcionario não encontrado" });
    }

    await query("DELETE FROM Funcionario WHERE PessoaCpfPessoa = $1", [id]);

    res.status(204).send();
  } catch (error) {
    console.error("Erro ao deletar funcionario:", error);

    if (error.code === "23503") {
      return res.status(400).json({
        error: "Não é possível deletar funcionario com dependências associadas",
      });
    }

    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

exports.obterFuncionarioPorCpf = async (req, res) => {
  try {
    const cpf = req.params.cpf;

    if (!cpf) {
      return res.status(400).json({ error: "CPF é obrigatório" });
    }

    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.obterFuncionarioPorCpf(cpf);
    } else {
      result = await query(`
        SELECT 
          f.PessoaCpfPessoa as cpf,
          f.salario,
          f.CargoIdCargo as id_cargo,
          c.nomeCargo as nome_cargo
        FROM Funcionario f
        INNER JOIN Cargo c ON f.CargoIdCargo = c.idCargo
        WHERE f.PessoaCpfPessoa = $1
      `, [cpf]);
    }

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Funcionário não encontrado" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Erro ao obter funcionário por CPF:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};