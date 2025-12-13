const { query } = require("../database");
const path = require("path");
const fs = require('fs');

exports.abrirCrudProduto = (req, res) => {
  console.log("produtoController - Rota /abrirCrudProduto - abrir o crudProduto");
  res.sendFile(path.join(__dirname, "../../frontend/produto/produto.html"));
};

// LISTAR PRODUTOS COM IMAGEM
exports.listarProdutos = async (req, res) => {
  try {
    let result;
    if (global.useMockData) {
      result = await global.mockDatabase.listarProdutos();
    } else {
      result = await query(`
        SELECT 
          idproduto,
          nomeproduto,
          precounitario,
          quantidadeemestoque
        FROM produto
        ORDER BY idproduto
      `);
    }
    
    // Adicionar caminho da imagem para cada produto
    const dirImages = path.join(__dirname, '../uploads/images');
    
    result.rows = result.rows.map(produto => {
      let imagemPath = null;
      
      if (fs.existsSync(dirImages)) {
        const arquivos = fs.readdirSync(dirImages);
        const imagemEncontrada = arquivos.find(arquivo => 
          arquivo.startsWith(`${produto.idproduto}.`)
        );
        
        if (imagemEncontrada) {
          imagemPath = `/uploads/images/${imagemEncontrada}`;
        }
      }
      
      return {
        ...produto,
        imagem_path: imagemPath
      };
    });
    
    res.json(result.rows);
  } catch (error) {
    console.error("Erro ao listar produtos:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

// CRIAR PRODUTO (COM IMAGEM)
exports.criarProduto = async (req, res) => {
  console.log("REQ.BODY:", req.body);
  console.log("REQ.FILE:", req.file);
  
  try {
    const { nomeproduto, precounitario, quantidadeemestoque } = req.body;

    // Validação básica
    if (!nomeproduto) {
      return res.status(400).json({
        error: "Nome do produto é obrigatório",
      });
    }

    if (isNaN(precounitario) || isNaN(quantidadeemestoque)) {
      return res.status(400).json({ 
        error: "Preço e quantidade em estoque devem ser números válidos" 
      });
    }

    console.log('💾 Inserindo produto no banco...');
    const result = await query(
      "INSERT INTO produto (nomeproduto, quantidadeemestoque, precounitario) VALUES ($1, $2, $3) RETURNING *",
      [nomeproduto, parseInt(quantidadeemestoque), parseFloat(precounitario)]
    );

    const produtoInserido = result.rows[0];
    const idProduto = produtoInserido.idproduto;

    // PROCESSAR IMAGEM SE ENVIADA
    if (req.file) {
      console.log('🖼️ Processando imagem...');
      
      const extensao = path.extname(req.file.originalname);
      const novoNomeArquivo = `${idProduto}${extensao}`;
      const caminhoAntigo = req.file.path;
      const caminhoNovo = path.join(__dirname, '../uploads/images', novoNomeArquivo);
      
      console.log(`   Renomeando: ${path.basename(caminhoAntigo)} → ${novoNomeArquivo}`);
      
      // Criar diretório se não existir
      const dirImages = path.join(__dirname, '../uploads/images');
      if (!fs.existsSync(dirImages)) {
        fs.mkdirSync(dirImages, { recursive: true });
      }
      
      // Verificar se já existe arquivo com esse ID e remover
      const arquivosExistentes = fs.readdirSync(dirImages);
      arquivosExistentes.forEach(arquivo => {
        if (arquivo.startsWith(`${idProduto}.`)) {
          const caminhoExistente = path.join(dirImages, arquivo);
          console.log(`   🗑️ Removendo imagem antiga: ${arquivo}`);
          fs.unlinkSync(caminhoExistente);
        }
      });
      
      // Renomear e mover o arquivo
      fs.renameSync(caminhoAntigo, caminhoNovo);
      console.log(`   ✅ Imagem salva: ${novoNomeArquivo}`);
      
      // Adicionar caminho da imagem ao objeto retornado
      produtoInserido.imagem_path = `/uploads/images/${novoNomeArquivo}`;
    }

    console.log('✅ Produto criado com sucesso!');
    console.log(`   ID: ${idProduto}`);
    console.log(`   Nome: ${nomeproduto}`);

    res.status(201).json(produtoInserido);
  } catch (error) {
    console.error("❌ Erro ao criar produto:", error);

    if (error.code === "23502") {
      return res.status(400).json({
        error: "Dados obrigatórios não fornecidos",
      });
    }

    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

// OBTER PRODUTO POR ID
exports.obterProduto = async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    if (isNaN(id)) {
      return res.status(400).json({ error: "ID deve ser um número válido" });
    }

    const result = await query(
      "SELECT * FROM produto WHERE idproduto = $1",
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Produto não encontrado" });
    }

    const produto = result.rows[0];
    
    // Verificar se existe imagem para este produto
    const dirImages = path.join(__dirname, '../uploads/images');
    if (fs.existsSync(dirImages)) {
      const arquivos = fs.readdirSync(dirImages);
      const imagemEncontrada = arquivos.find(arquivo => 
        arquivo.startsWith(`${id}.`)
      );
      
      if (imagemEncontrada) {
        produto.imagem_path = `/uploads/images/${imagemEncontrada}`;
      }
    }

    res.json(produto);
  } catch (error) {
    console.error("Erro ao obter produto:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

// ATUALIZAR PRODUTO (COM IMAGEM)
exports.atualizarProduto = async (req, res) => {
  console.log("REQ.BODY:", req.body);
  console.log("REQ.FILE:", req.file);
  
  try {
    const id = parseInt(req.params.id);
    const { nomeproduto, precounitario, quantidadeemestoque } = req.body;

    if (isNaN(precounitario) || isNaN(quantidadeemestoque)) {
      return res.status(400).json({ 
        error: "Preço e quantidade em estoque devem ser números válidos" 
      });
    }

    // Verifica se o produto existe
    const existingProductResult = await query(
      "SELECT * FROM produto WHERE idproduto = $1",
      [id]
    );

    if (existingProductResult.rows.length === 0) {
      return res.status(404).json({ error: "Produto não encontrado" });
    }

    // Atualiza o produto
    const updateResult = await query(
      `UPDATE produto 
       SET nomeproduto = $1, precounitario = $2, quantidadeemestoque = $3 
       WHERE idproduto = $4 RETURNING *`,
      [nomeproduto, parseFloat(precounitario), parseInt(quantidadeemestoque), id]
    );

    // PROCESSAR NOVA IMAGEM SE ENVIADA
    if (req.file) {
      console.log('🖼️ Processando nova imagem...');
      
      const extensao = path.extname(req.file.originalname);
      const novoNomeArquivo = `${id}${extensao}`;
      const caminhoAntigo = req.file.path;
      const caminhoNovo = path.join(__dirname, '../uploads/images', novoNomeArquivo);
      
      console.log(`   Renomeando: ${path.basename(caminhoAntigo)} → ${novoNomeArquivo}`);
      
      const dirImages = path.join(__dirname, '../uploads/images');
      
      // Remover imagens antigas deste produto
      if (fs.existsSync(dirImages)) {
        const arquivos = fs.readdirSync(dirImages);
        arquivos.forEach(arquivo => {
          if (arquivo.startsWith(`${id}.`)) {
            const caminhoExistente = path.join(dirImages, arquivo);
            console.log(`   🗑️ Removendo imagem antiga: ${arquivo}`);
            fs.unlinkSync(caminhoExistente);
          }
        });
      }
      
      // Renomear e mover o arquivo
      fs.renameSync(caminhoAntigo, caminhoNovo);
      console.log(`   ✅ Nova imagem salva: ${novoNomeArquivo}`);
      
      // Adicionar caminho da imagem ao objeto retornado
      updateResult.rows[0].imagem_path = `/uploads/images/${novoNomeArquivo}`;
    }

    console.log('✅ Produto atualizado com sucesso!');
    console.log(`   ID: ${id}`);

    res.json(updateResult.rows[0]);
  } catch (error) {
    console.error("❌ Erro ao atualizar produto:", error);
    res.status(500).json({ error: "Erro interno do servidor" });
  }
};

// DELETAR PRODUTO (E SUA IMAGEM)
exports.deletarProduto = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    
    // Verifica se o produto existe
    const existingProductResult = await query(
      "SELECT * FROM produto WHERE idproduto = $1",
      [id]
    );

    if (existingProductResult.rows.length === 0) {
      return res.status(404).json({ error: "Produto não encontrado" });
    }

    // Remover imagem se existir
    const dirImages = path.join(__dirname, '../uploads/images');
    if (fs.existsSync(dirImages)) {
      const arquivos = fs.readdirSync(dirImages);
      arquivos.forEach(arquivo => {
        if (arquivo.startsWith(`${id}.`)) {
          const caminhoImagem = path.join(dirImages, arquivo);
          console.log(`🗑️ Removendo imagem: ${arquivo}`);
          fs.unlinkSync(caminhoImagem);
        }
      });
    }

    // Deleta o produto
    await query("DELETE FROM produto WHERE idproduto = $1", [id]);

    console.log(`✅ Produto ${id} deletado com sucesso!`);
    res.status(204).send();
  } catch (error) {
    console.error("Erro ao deletar produto:", error);

    if (error.code === "23503") {
      return res.status(400).json({
        error: "Não é possível deletar produto com dependências associadas",
      });
    }

    res.status(500).json({ error: "Erro interno do servidor" });
  }
};