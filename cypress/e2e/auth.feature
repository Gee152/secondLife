# language: pt
Funcionalidade: Autenticação na Agenda Clínica
  Como profissional de saúde
  Quero me autenticar com segurança na aplicação Second Life
  Para acessar a agenda e os prontuários das pacientes

  Cenário: Exibir tela de login quando não há sessão ativa
    Dado que acesso a página inicial sem sessão ativa
    Então devo visualizar o título "Second Life"
    E devo visualizar o botão "Entrar"

  Cenário: Criar uma nova conta e acessar a agenda
    Dado que acesso a página inicial sem sessão ativa
    Quando seleciono a aba "Criar conta"
    E preencho o nome "Dra. Ana Carolina", o e-mail "carol@teste.com" e a senha "senha123"
    E envio o formulário de autenticação
    Então devo visualizar a agenda clínica com os filtros de dia
