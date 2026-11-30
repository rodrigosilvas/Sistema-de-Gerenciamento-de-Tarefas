# Em Dia · Gerenciador de tarefas

Implementação da Opção A do Trabalho 3. A aplicação usa HTML, CSS e JavaScript, sem dependências de instalação ou etapa de build.

## Como executar

Abra `index.html` em um navegador moderno. Para validar a persistência e a API nas mesmas condições da publicação, use um servidor estático local ou abra a versão hospedada. Os dados ficam no LocalStorage da origem em que o site foi aberto. Cada navegador ou perfil mantém sua própria lista.

## Como usar

1. Clique em **Nova tarefa** e preencha o título. Selecione a categoria e a prioridade, adicione uma descrição e informe a data de vencimento se necessário.
2. Use a caixa de seleção para concluir ou reabrir uma tarefa. Use **Editar** para modificar os campos e **Excluir** para abrir a confirmação.
3. Combine os filtros **Todas**, **Ativas** e **Concluídas** com a busca por título, descrição ou categoria. As estatísticas sempre abrangem a lista inteira.
4. Arraste a alça à esquerda do cartão para reordenar. As setas oferecem a mesma ação por teclado ou toque. Ao filtrar, apenas as posições ocupadas por tarefas visíveis são reorganizadas.
5. Use **Modo escuro** para alternar o tema e **Exportar JSON** para baixar todas as tarefas na ordem salva.
6. Use **Carregar exemplos** para adicionar até cinco tarefas de demonstração. Clicar novamente não duplica exemplos que ainda estão na lista.

## API pública

O botão de exemplos consulta [JSONPlaceholder](https://jsonplaceholder.typicode.com/), na rota `GET /users/1/todos`. O endpoint fornece dados fictícios e é público. O código usa Fetch API com `async/await`, valida a resposta, encerra a solicitação após oito segundos e mostra indicador de carregamento ou mensagem de erro. O funcionamento da lista pessoal independe da API.

## Estrutura

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Estrutura semântica, formulário, diálogos e modelo dos cartões |
| `css/style.css` | Layout responsivo, estados de interação e temas |
| `js/app.js` | Eventos, renderização, validação, estado e ações |
| `js/api.js` | Consulta e transformação dos dados externos |
| `js/storage.js` | Leitura e gravação usando LocalStorage e JSON |
| `images/marca.svg` | Marca e ícone da aba |
