export const CHECKLIST_100_GROUPS = [
  {
    id: 'historia-tarefas',
    title: 'História e Tarefas',
    subtitle: 'Campanha principal, assaltos, operações de gangue e receptadores',
    items: [
      { id: 'c100-historia', label: 'Terminar a história principal', type: 'check', note: 'Concluir o Capítulo 5 ("The End of the Road")' },
      { id: 'c100-opcionais', label: 'Tarefas opcionais', type: 'counter', target: 100, max: 100, step: 1, note: 'Ícones roxos e pretos com letras rosa (existem mais de 200)' },
      { id: 'c100-gangues', label: 'Operações de gangue', type: 'counter', target: 39, max: 40, step: 1, note: 'Exige todos os itens-chave de cada uma (40 na Ultimate)' },
      { id: 'c100-bancos', label: 'Bancos assaltados', type: 'counter', target: 22, max: 22, step: 1, note: '14 bancos comuns (gaveta + cofre) e 8 grandes (cofre-forte)' },
      { id: 'c100-payday', label: 'Payday Loans', type: 'counter', target: 7, max: 7, step: 1, note: 'Todas as 7 unidades exigidas' },
      { id: 'c100-joalherias', label: "Joalherias e penhores (Smash 'N' Grab)", type: 'counter', target: 34, max: 35, step: 1, note: '34 de 35 com o cofre dos fundos' },
      { id: 'c100-lojas', label: 'Assaltos a lojas (Stick Ups)', type: 'counter', target: 50, max: 91, step: 1, note: 'Conveniência, lanchonetes e bebidas (50 de 91)' },
      { id: 'c100-narcoticos', label: 'Vender narcóticos a receptadores', type: 'counter', target: 100000, max: 100000, step: 10000, currency: true, note: 'Tyrone paga o melhor valor' },
      { id: 'c100-joias', label: 'Vender joias a receptadores', type: 'counter', target: 100000, max: 100000, step: 10000, currency: true, note: 'Joias roubadas em Smash \'N\' Grab' },
      { id: 'c100-notas', label: 'Lavar cédulas marcadas', type: 'counter', target: 250000, max: 250000, step: 25000, currency: true, note: 'Yasmani (Little Cuba) paga o valor cheio' },
      { id: 'c100-veiculos-venda', label: 'Vender veículos a receptadores', type: 'counter', target: 200000, max: 200000, step: 25000, currency: true, note: 'Os carros da lista do Randy já completam essa meta' }
    ]
  },
  {
    id: 'exploracao-atividades',
    title: 'Exploração e Atividades',
    subtitle: 'Coletáveis, esportes, estandes, drones, corridas e caçadas',
    items: [
      { id: 'c100-kenton', label: 'Conjuntos do Kenton (mergulhos)', type: 'counter', target: 5, max: 7, step: 1, note: '5 de 7 conjuntos (tutorial não conta)' },
      { id: 'c100-subaquaticas', label: 'Descobertas subaquáticas', type: 'counter', target: 33, max: 33, step: 1, note: 'Todas as 33 exigidas — leve equipamento de mergulho' },
      { id: 'c100-cartas', label: 'Coleções de cartas colecionáveis', type: 'counter', target: 15, max: 18, step: 1, note: '15 de 18 conjuntos (pule 3 conjuntos de 36 cartas)' },
      { id: 'c100-waink', label: 'Locais escaneados no WAiNK', type: 'counter', target: 100, max: 108, step: 1, note: '100 de 103 escaneáveis (arte Ahol não conta)' },
      { id: 'c100-revistas', label: 'Revistas, livros e HQs', type: 'counter', target: 30, max: 34, step: 1, note: '27 revistas/HQs + 7 Book Swaps em qualquer combinação' },
      { id: 'c100-meditacoes', label: 'Meditações', type: 'counter', target: 15, max: 18, step: 1, note: 'Faça em dupla com Jason e Lucia para contar 2x' },
      { id: 'c100-flamingos', label: 'Flamingos de cocaína', type: 'counter', target: 100, max: 125, step: 1, note: '100 de 125 — use o foco ou verifique o marcador de acerto' },
      { id: 'c100-playlists', label: 'Playlists únicas', type: 'counter', target: 2, max: 2, step: 1, note: 'The Sniper of La Perle (4 cartazes) e The Vault (boate)' },
      { id: 'c100-estilos', label: 'Estilos descobertos', type: 'counter', target: 70, max: 79, step: 1, note: 'Revistas de estilo, tatuagens e 34 relógios de luxo' },
      { id: 'c100-corridas', label: 'Corridas vencidas', type: 'counter', target: 30, max: 40, step: 1, note: '30 de 40 corridas diferentes' },
      { id: 'c100-desafios-corrida', label: 'Desafios de corrida no ouro', type: 'counter', target: 10, max: 13, step: 1, note: '10 de 13 no ouro' },
      { id: 'c100-estandes', label: 'Ouros nos Estandes de Tiro', type: 'counter', target: 42, max: 42, step: 1, note: 'Todos os 42 exigidos (24 Rodgers Ranch + 18 Griffin)' },
      { id: 'c100-drones', label: 'Corridas de drone Top Fun', type: 'counter', target: 42, max: 42, step: 1, note: 'Todas as 42 provas (28 tempos-alvo + 14 conclusões)' },
      { id: 'c100-videogames', label: 'Videogames abertos', type: 'counter', target: 4, max: 4, step: 1, note: 'Basta abrir cada um dos 4 jogos e sair' },
      { id: 'c100-sinuca', label: 'Adversários de sinuca', type: 'counter', target: 5, max: 7, step: 1, note: '5 de 7 — leve dinheiro em espécie' },
      { id: 'c100-minigolfe', label: 'Campos de minigolfe', type: 'counter', target: 2, max: 3, step: 1, note: '2 de 3 — partidas de 9 buracos bastam' },
      { id: 'c100-basquete', label: 'Cestas de basquete', type: 'counter', target: 90, max: 100, step: 1, note: '90 de 100 — use o foco para acertar o tempo' },
      { id: 'c100-acrobacias', label: 'Acrobacias concluídas', type: 'counter', target: 300, max: 397, step: 1, note: '300 de 397 (saltos, pontes, voos de faca e base jumps)' },
      { id: 'c100-desafios', label: 'Desafios concluídos', type: 'counter', target: 70, max: 80, step: 1, note: '70 de 80 — dá para pular os 10 mais chatos' },
      { id: 'c100-cacadas', label: 'Caçadas do Bret (Target Decks)', type: 'counter', target: 15, max: 15, step: 1, note: 'Todas as 15 caçadas exigidas (só Jason)' }
    ]
  },
  {
    id: 'descobertas',
    title: 'Descobertas',
    subtitle: 'Escaneie veículos e estude animais desde o Capítulo 1',
    items: [
      { id: 'c100-veiculos', label: 'Veículos base escaneados (WAiNK)', type: 'counter', target: 200, max: 277, step: 1, note: 'Modelos base (veículos "Standout" não contam)' },
      { id: 'c100-armas', label: 'Armas padrão descobertas', type: 'counter', target: 50, max: 66, step: 1, note: '53 de fogo, 9 brancas e 4 explosivos (basta segurar)' },
      { id: 'c100-animais', label: 'Animais estudados com binóculo', type: 'counter', target: 100, max: 255, step: 1, note: 'Cada raça de cão e gato conta; peixes contam nadando perto' }
    ]
  }
];

export const ALL_CHECKLIST_100_ITEMS = CHECKLIST_100_GROUPS.flatMap((g) => g.items);
