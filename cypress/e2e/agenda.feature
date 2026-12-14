# language: pt
Funcionalidade: Gestão de Agenda e Prontuário Pélvico
  Como profissional de saúde autenticada
  Quero visualizar consultas, filtrar por dia, cadastrar pacientes e abrir prontuários
  Para gerenciar meus atendimentos clínicos

  Contexto:
    Dado que estou autenticada na aplicação

  Cenário: Alternar entre os filtros Amanhã, Hoje e Dashboard
    Quando clico no filtro "Hoje"
    Então o filtro "Hoje" deve estar ativo
    Quando clico no filtro "Dashboard"
    Então devo visualizar o painel de métricas da agenda

  Cenário: Cadastrar uma nova paciente na agenda
    Quando clico no botão de nova paciente
    E preencho os dados da paciente "Mariana Silva" com telefone "11999998888"
    E salvo o cadastro da paciente
    Então devo visualizar "Mariana Silva" na lista de agendamentos
