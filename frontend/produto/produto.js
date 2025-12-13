const API_BASE_URL = 'http://localhost:3001';
let currentPersonId = null;
let operacao = null;

// Elementos do DOM
const form = document.getElementById('produtoForm');
const searchId = document.getElementById('searchId');
const btnBuscar = document.getElementById('btnBuscar');
const btnIncluir = document.getElementById('btnIncluir');
const btnAlterar = document.getElementById('btnAlterar');
const btnExcluir = document.getElementById('btnExcluir');
const btnCancelar = document.getElementById('btnCancelar');
const btnSalvar = document.getElementById('btnSalvar');
const produtosTableBody = document.getElementById('produtosTableBody');
const messageContainer = document.getElementById('messageContainer');
const imagemInput = document.getElementById('imagem');
const imagemPreview = document.getElementById('imagemPreview');

// Carregar lista de produtos ao inicializar
document.addEventListener('DOMContentLoaded', () => {
    carregarProdutos();
});

// Event Listeners
btnBuscar.addEventListener('click', buscarProduto);
btnIncluir.addEventListener('click', incluirProduto);
btnAlterar.addEventListener('click', alterarProduto);
btnExcluir.addEventListener('click', excluirProduto);
btnCancelar.addEventListener('click', cancelarOperacao);
btnSalvar.addEventListener('click', salvarOperacao);

// Event listener para preview da imagem
imagemInput.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            imagemPreview.innerHTML = `<img src="${e.target.result}" alt="Preview da imagem">`;
        };
        reader.readAsDataURL(file);
    } else {
        imagemPreview.innerHTML = '';
    }
});

mostrarBotoes(true, false, false, false, false, false);
bloquearCampos(false);

// Função para mostrar mensagens
function mostrarMensagem(texto, tipo = 'info') {
    messageContainer.innerHTML = `<div class="message ${tipo}">${texto}</div>`;
    setTimeout(() => {
        messageContainer.innerHTML = '';
    }, 3000);
}

function bloquearCampos(bloquearPrimeiro) {
    const inputs = form.querySelectorAll('input, select');
    inputs.forEach((input, index) => {
        if (index === 0) {
            input.disabled = bloquearPrimeiro;
        } else {
            input.disabled = !bloquearPrimeiro;
        }
    });
}

// Função para limpar formulário
function limparFormulario() {
    form.reset();
    currentPersonId = null;
    imagemPreview.innerHTML = '';
}

function mostrarBotoes(btBuscar, btIncluir, btAlterar, btExcluir, btSalvar, btCancelar) {
    btnBuscar.style.display = btBuscar ? 'inline-block' : 'none';
    btnIncluir.style.display = btIncluir ? 'inline-block' : 'none';
    btnAlterar.style.display = btAlterar ? 'inline-block' : 'none';
    btnExcluir.style.display = btExcluir ? 'inline-block' : 'none';
    btnSalvar.style.display = btSalvar ? 'inline-block' : 'none';
    btnCancelar.style.display = btCancelar ? 'inline-block' : 'none';
}

// Função para buscar produto por ID
async function buscarProduto() {
    const id = searchId.value.trim();
    if (!id) {
        mostrarMensagem('Digite um ID para buscar', 'warning');
        return;
    }
    bloquearCampos(false);
    searchId.focus();
    
    try {
        const response = await fetch(`${API_BASE_URL}/produtos/${id}`);

        if (response.ok) {
            const produto = await response.json();
            preencherFormulario(produto);
            mostrarBotoes(true, false, true, true, false, false);
            mostrarMensagem('Produto encontrado!', 'success');
        } else if (response.status === 404) {
            limparFormulario();
            searchId.value = id;
            mostrarBotoes(true, true, false, false, false, false);
            mostrarMensagem('Produto não encontrado. Você pode incluir um novo produto.', 'info');
            bloquearCampos(false);
        } else {
            throw new Error('Erro ao buscar produto');
        }
    } catch (error) {
        console.error('Erro:', error);
        mostrarMensagem('Erro ao buscar produto', 'error');
    }
}

// Função para preencher formulário com dados do produto
function preencherFormulario(produto) {
    currentPersonId = produto.idproduto;
    searchId.value = produto.idproduto;
    document.getElementById('nomeproduto').value = produto.nomeproduto || '';
    document.getElementById('precounitario').value = produto.precounitario || '';
    document.getElementById('quantidadeemestoque').value = produto.quantidadeemestoque || '';
    
    // Exibir imagem se existir
    if (produto.imagem_path) {
        imagemPreview.innerHTML = `<img src="${produto.imagem_path}" alt="Imagem do produto">`;
    } else {
        imagemPreview.innerHTML = '<p style="color: #999;">Sem imagem cadastrada</p>';
    }
}  

// Função para incluir produto
async function incluirProduto() {
    mostrarMensagem('Digite os dados!', 'success');
    currentPersonId = searchId.value;
    limparFormulario();
    searchId.value = currentPersonId;
    bloquearCampos(true);
    mostrarBotoes(false, false, false, false, true, true); 
    document.getElementById('nomeproduto').focus();
    document.getElementById('precounitario').value = '';
    document.getElementById('quantidadeemestoque').value = '';
    operacao = 'incluir';
}

// Função para alterar produto
async function alterarProduto() {
    mostrarMensagem('Digite os dados!', 'success');
    bloquearCampos(true);
    mostrarBotoes(false, false, false, false, true, true); 
    document.getElementById('nomeproduto').focus();
    document.getElementById('precounitario').disabled = false;
    document.getElementById('quantidadeemestoque').disabled = false;
    operacao = 'alterar';
}

// Função para excluir produto
async function excluirProduto() {
    if (!currentPersonId) {
        mostrarMensagem('Nenhum produto selecionado para exclusão', 'warning');
        return;
    }

    if (!confirm(`Tem certeza que deseja excluir o produto ${currentPersonId}?`)) {
        return;
    }

    try {
        mostrarMensagem('Excluindo produto...', 'info');
        
        const response = await fetch(`${API_BASE_URL}/produtos/${currentPersonId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            mostrarMensagem('Produto excluído com sucesso!', 'success');
            limparFormulario();
            carregarProdutos();
            mostrarBotoes(true, false, false, false, false, false);
            bloquearCampos(false);
            searchId.focus();
        } else if (response.status === 404) {
            mostrarMensagem('Produto não encontrado', 'warning');
        } else if (response.status === 400) {
            const errorData = await response.json();
            mostrarMensagem(errorData.error || 'Erro ao excluir produto', 'error');
        } else {
            throw new Error(`Erro ${response.status}: ${response.statusText}`);
        }
    } catch (error) {
        console.error('Erro ao excluir produto:', error);
        mostrarMensagem('Erro de conexão ao excluir produto', 'error');
    }
}

// Função salvarOperacao
async function salvarOperacao() {
    console.log('Operação:', operacao + ' - currentPersonId: ' + currentPersonId + ' - searchId: ' + searchId.value);

    if (operacao === 'excluir') {
        await excluirProduto();
        return;
    }

    // Para incluir e alterar, usa FormData
    const formData = new FormData(form);
    
    // Adicionar o ID do produto ao FormData (somente para alterar)
    if (operacao === 'alterar') {
        formData.set('idproduto', currentPersonId);
    }
    
    let response = null;
    try {
        if (operacao === 'incluir') {
            response = await fetch(`${API_BASE_URL}/produtos`, {
                method: 'POST',
                body: formData
            });
        } else if (operacao === 'alterar') {
            response = await fetch(`${API_BASE_URL}/produtos/${currentPersonId}`, {
                method: 'PUT',
                body: formData
            });
        }

        if (response && response.ok) {
            const novoProduto = await response.json();
            mostrarMensagem('Operação ' + operacao + ' realizada com sucesso!', 'success');
            limparFormulario();
            carregarProdutos();
            mostrarBotoes(true, false, false, false, false, false);
            bloquearCampos(false);
            searchId.focus();
        } else if (response) {
            const error = await response.json();
            mostrarMensagem(error.error || 'Erro ao ' + operacao + ' produto', 'error');
        }
    } catch (error) {
        console.error('Erro:', error);
        mostrarMensagem('Erro ao ' + operacao + ' produto', 'error');
    }
}

// Função para cancelar operação
function cancelarOperacao() {
    limparFormulario();
    mostrarBotoes(true, false, false, false, false, false);
    bloquearCampos(false);
    searchId.focus();
    mostrarMensagem('Operação cancelada', 'info');
}

// Função para carregar lista de produtos
async function carregarProdutos() {
    try {
        const response = await fetch(`${API_BASE_URL}/produtos`);
        if (response.ok) {
            const produtos = await response.json();
            renderizarTabelaProdutos(produtos);
        } else {
            throw new Error('Erro ao carregar produtos');
        }
    } catch (error) {
        console.error('Erro:', error);
        mostrarMensagem('Erro ao carregar lista de produtos', 'error');
    }
}

// CORRIGIDO: Função para renderizar tabela com imagens funcionando
function renderizarTabelaProdutos(produtos) {
    produtosTableBody.innerHTML = '';

    produtos.forEach(produto => {
        const row = document.createElement('tr');
        
        // Criar elemento de imagem com fallback
        let imagemHtml;
        if (produto.imagem_path) {
            imagemHtml = `
                <img src="${produto.imagem_path}" 
                     alt="${produto.nomeproduto}" 
                     class="table-image" 
                     onerror="this.onerror=null; this.style.display='none'; this.parentElement.innerHTML='❌ Sem imagem';"
                     style="width: 60px; height: 60px; object-fit: cover; border-radius: 10px; cursor: pointer;">
            `;
        } else {
            imagemHtml = '<span style="color: #999;">📷 Sem imagem</span>';
        }
            
        row.innerHTML = `
            <td>
                <button class="btn-id" onclick="selecionarProduto(${produto.idproduto})">
                    ${produto.idproduto}
                </button>
            </td>
            <td>${produto.nomeproduto}</td>
            <td>R$ ${Number(produto.precounitario).toFixed(2)}</td>
            <td>${produto.quantidadeemestoque}</td>
            <td>${imagemHtml}</td>
        `;
        produtosTableBody.appendChild(row);
    });
}

// Função para selecionar produto da tabela
async function selecionarProduto(id) {
    searchId.value = id;
    await buscarProduto();
}