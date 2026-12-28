import { projects } from '../projects'
import { contactClick } from '../contact'
import './guide.css'

type Field = 'kind' | 'goal' | 'action' | 'domain' | 'task' | 'today' | 'users' | 'need'
  | 'channel' | 'topic' | 'priority' | 'handoff'
type Answers = Partial<Record<Field, string>>
type Question = {
  field: Field
  label: string
  prompt: string
  hint?: string
  options: Record<string, string>
}

export type GuideFlow = { step: number; answers: Answers; editing: boolean }
export const firstStep: GuideFlow = { step: 0, answers: {}, editing: false }

type Service = 'site' | 'system' | 'automation'

const automationQuestions: Question[] = [
  {
    field: 'channel', label: 'Canal', prompt: 'Por onde seus clientes falam com você?',
    options: {
      whatsapp: 'WhatsApp', instagram: 'Instagram', messenger: 'Messenger', site: 'Chat do site',
      multiple: 'Vários canais', other: 'Outro canal',
    },
  },
  {
    field: 'topic', label: 'Assunto frequente', prompt: 'O que seus clientes mais perguntam?',
    options: {
      price: 'Preços e orçamentos', hours: 'Horários e localização', booking: 'Agendamentos',
      orders: 'Andamento de pedidos', other: 'Outros assuntos',
    },
  },
  {
    field: 'priority', label: 'Prioridade', prompt: 'O que você quer facilitar primeiro?',
    options: {
      faq: 'Responder perguntas repetidas', after: 'Atender fora do expediente',
      intake: 'Coletar dados para o atendimento', route: 'Encaminhar para a equipe certa',
    },
  },
  {
    field: 'handoff', label: 'Atendimento humano', prompt: 'Quando sua equipe deve assumir?',
    options: {
      request: 'Quando o cliente pedir', complex: 'Em casos mais complexos',
      start: 'Logo após a primeira triagem', unsure: 'Preciso de orientação',
    },
  },
]

function automationSuggestion({ channel, topic, priority, handoff }: Answers) {
  const channels: Record<string, string> = {
    whatsapp: 'no WhatsApp', instagram: 'no Instagram', messenger: 'no Messenger',
    site: 'no chat do site', multiple: 'em vários canais',
  }
  const priorities: Record<string, string> = {
    faq: 'Respostas rápidas', after: 'Atendimento fora do horário',
    intake: 'Triagem inicial', route: 'Distribuição de conversas',
  }
  const examples: Record<string, string> = {
    price: 'Pergunte qual produto ou serviço o cliente quer orçar.',
    hours: 'Informe o endereço e o horário da unidade escolhida.',
    booking: 'Pergunte o serviço e a data que o cliente prefere.',
    orders: 'Peça o número do pedido para localizar a compra.',
  }
  const handoffs: Record<string, string> = {
    request: 'Deixe a opção de falar com a equipe sempre visível.',
    complex: 'Se a dúvida fugir do roteiro, passe a conversa para a equipe.',
    start: 'Passe o resumo à equipe logo após a primeira resposta.',
    unsure: 'Podemos definir juntos quando a equipe entra na conversa.',
  }
  const title = [priorities[priority ?? ''] ?? 'Atendimento automatizado', channels[channel ?? '']].join(' ').trim()
  const example = examples[topic ?? ''] ?? 'Comece perguntando o motivo do contato.'
  const text = priority === 'after' ? `Avise quando a equipe volta. ${example}`
    : priority === 'route' ? `Identifique qual setor pode ajudar. ${example}`
    : priority === 'faq' ? `Comece pela dúvida mais comum. ${example}`
    : example
  return { title, text, setup: handoffs[handoff ?? ''] }
}

const systemQuestions: Question[] = [
  {
    field: 'task', label: 'Prioridade', prompt: 'O que você quer organizar?',
    options: {
      orders: 'Pedidos e entregas', agenda: 'Agenda e reservas', stock: 'Estoque e compras',
      tasks: 'Tarefas da equipe', other: 'Outro processo',
    },
  },
  {
    field: 'today', label: 'Controle atual', prompt: 'Como você faz esse controle hoje?',
    options: {
      sheets: 'Em planilhas', messages: 'Por mensagens', paper: 'No papel',
      software: 'Em outro sistema', none: 'Ainda não tenho um controle',
    },
  },
  {
    field: 'users', label: 'Usuários', prompt: 'Quem vai usar o sistema?',
    options: {
      solo: 'Só eu', team: 'Minha equipe', clients: 'Equipe e clientes', partners: 'Equipe e parceiros',
    },
  },
  {
    field: 'need', label: 'Objetivo', prompt: 'O que mais facilitaria sua rotina?',
    options: {
      status: 'Ver o andamento em tempo real', alerts: 'Receber avisos de prazos',
      repeat: 'Evitar digitar os mesmos dados', reports: 'Gerar relatórios', unsure: 'Preciso de orientação',
    },
  },
]

function systemSuggestion({ task, today, users, need }: Answers) {
  const tasks: Record<string, [string, string]> = {
    orders: ['Gestão de pedidos', 'Acompanhe cada pedido da entrada até a entrega.'],
    agenda: ['Agenda de reservas', 'Veja horários livres e reservas confirmadas na mesma tela.'],
    stock: ['Controle de estoque', 'Registre entradas e saídas para saber o que precisa repor.'],
    tasks: ['Gestão de tarefas', 'Organize as tarefas por responsável, prazo e etapa.'],
  }
  const [title, intro] = tasks[task ?? ''] ?? ['Por onde começar', 'Escolha uma tarefa que toma tempo na sua rotina.']
  const features: Record<string, string> = {
    status: 'Um painel pode mostrar o que ainda está pendente.',
    alerts: 'Receba avisos antes de cada prazo.',
    repeat: 'Preencha cada dado uma vez e reutilize nas outras etapas.',
    reports: 'Compare os resultados em relatórios por período.',
    unsure: 'Vamos identificar juntos onde há mais retrabalho.',
  }
  const access: Record<string, string> = {
    clients: 'Cada cliente pode consultar os próprios dados.',
    partners: 'Defina o que cada parceiro pode consultar.',
    team: 'Organize os acessos por função.',
    solo: 'Comece com uma tela de prioridades do dia.',
  }
  const transition: Record<string, string> = {
    sheets: 'Podemos avaliar quais planilhas importar.',
    messages: 'Reúna os dados que hoje ficam nas conversas.',
    paper: 'Comece pelos campos que você já anota.',
    software: 'Vamos conferir o que dá para migrar do sistema atual.',
    none: 'Registre só o essencial no início.',
  }
  const setup = [transition[today ?? ''], access[users ?? '']].join(' ').trim()
  return { title, text: [intro, features[need ?? '']].join(' ').trim(), setup }
}

function questions({ kind, goal }: Answers, service: Service): Question[] {
  if (service === 'system') return systemQuestions
  if (service === 'automation') return automationQuestions
  const campaign = kind === 'campaign'
  const renewal = kind === 'renew'
  return [
    {
      field: 'kind', label: 'Projeto', prompt: 'O que você tem em mente?',
      options: {
        new: 'Criar um site do zero',
        renew: 'Renovar meu site atual',
        campaign: 'Criar uma página de campanha',
      },
    },
    campaign ? {
      field: 'goal', label: 'Oferta', prompt: 'O que você quer divulgar na campanha?',
      options: {
        launch: 'Um lançamento',
        deal: 'Uma promoção',
        event: 'Um evento ou curso',
        service: 'Um serviço',
      },
    } : {
      field: 'goal', label: 'Objetivo',
      prompt: renewal ? 'O que você quer conseguir com a renovação?' : 'Qual é o principal objetivo do site?',
      options: {
        attract: 'Atrair novos clientes',
        present: 'Apresentar minha empresa',
        orders: 'Receber pedidos e orçamentos',
        unsure: 'Ainda estou descobrindo',
      },
    },
    campaign ? {
      field: 'action', label: 'Ação na página',
      prompt: goal === 'event' ? 'Como você quer receber as inscrições?' : 'O que você quer que a pessoa faça na página?',
      options: {
        form: 'Preencher um formulário', chat: 'Chamar no WhatsApp',
        ...(goal === 'event' ? { register: 'Ir para a página de inscrição' } : { buy: 'Ir para a página de compra' }),
      },
    } : {
      field: 'action', label: 'Função principal',
      prompt: goal === 'orders' ? 'Como você prefere receber os pedidos?' : 'O que o visitante precisa conseguir fazer?',
      options: goal === 'orders'
        ? { chat: 'Pelo WhatsApp', form: 'Por um formulário', catalog: 'Por um catálogo com pedidos' }
        : { chat: 'Falar pelo WhatsApp', quote: 'Pedir um orçamento', book: 'Agendar um horário', browse: 'Explorar produtos ou serviços' },
    },
    {
      field: 'domain', label: 'Domínio e hospedagem',
      prompt: 'Você já tem domínio e hospedagem?',
      hint: 'O domínio é o endereço do site. A hospedagem é onde ele fica no ar.',
      options: {
        both: 'Tenho os dois', domain: 'Só tenho o domínio', hosting: 'Só tenho a hospedagem',
        neither: 'Ainda não tenho nenhum', unsure: 'Não tenho certeza',
      },
    },
  ]
}

export function guideTitle(flow: GuideFlow, service: Service) {
  const count = questions(flow.answers, service).length
  if (flow.step === count) return 'Sugestão do Pingo'
  const name = service === 'automation' ? 'Automação' : service === 'system' ? 'Sistema'
    : flow.answers.kind === 'campaign' && flow.step > 0 ? 'Campanha' : 'Site'
  return `${name} · ${flow.step + 1} de ${count}`
}

function suggestion({ kind, goal, action, domain }: Answers) {
  const campaign = kind === 'campaign'
  const event = goal === 'event'
  const title = campaign ? (event ? 'Página de inscrições' : 'Página de campanha')
    : action === 'catalog' ? 'Site com catálogo'
    : action === 'book' ? 'Site com agendamento'
    : kind === 'renew' ? 'Renovação do seu site'
    : action === 'quote' ? 'Site para pedidos de orçamento'
    : goal === 'orders' ? 'Site para receber pedidos'
    : goal || action || kind ? 'Site institucional' : 'Vamos definir o projeto juntos?'

  const intro: Record<string, string> = {
    launch: 'Mostre o que muda com o lançamento e quando ele estará disponível.',
    event: 'Reúna a programação, as datas e o valor em uma página.',
    deal: 'Destaque a oferta, o prazo e as condições logo no início.',
    service: 'Apresente o serviço e mostre um exemplo do resultado.',
    present: 'Mostre sua empresa e alguns trabalhos recentes.',
    attract: 'Mostre como você resolve o problema do cliente com um caso real.',
    orders: 'Apresente os produtos ou serviços com fotos e detalhes.',
  }
  const next: Record<string, string> = {
    chat: event ? 'Receba as inscrições pelo WhatsApp.' : 'Destaque um botão de contato pelo WhatsApp.',
    form: event ? 'Um formulário curto facilita a inscrição.' : campaign
      ? 'Peça só os dados necessários para retornar o contato.' : 'Um formulário curto ajuda a receber os dados do pedido.',
    quote: 'Inclua um pedido de orçamento junto de cada serviço.',
    book: 'Ao lado de cada serviço, deixe o cliente escolher um horário.',
    browse: 'Organize as opções por categoria para facilitar a escolha.',
    catalog: 'Deixe o cliente escolher os itens e enviar o pedido pelo catálogo.',
    register: 'Dê destaque ao link de inscrição para quem já quer garantir a vaga.',
    buy: 'Leve quem já decidiu comprar direto à página de pagamento.',
  }
  const setup: Record<string, string> = {
    both: 'Vamos conferir se o plano que você já tem atende ao projeto.',
    domain: 'Podemos ajudar a escolher a hospedagem.',
    hosting: 'Vamos orientar o registro e a conexão do domínio à hospedagem.',
    neither: 'Podemos ajudar a escolher o domínio e a hospedagem.',
    unsure: 'Podemos conferir juntos o que você já contratou.',
  }
  const fallback = campaign ? 'Concentre a oferta e o próximo passo em uma única página.'
    : kind === 'renew' ? 'Vamos revisar o site atual e facilitar o caminho até o contato.'
    : kind || action || goal ? 'Comece mostrando o que sua empresa faz e para quem.'
    : 'Conte sua ideia à equipe para escolher entre um site e uma página de campanha.'
  return { title, text: [intro[goal ?? ''] ?? fallback, next[action ?? '']].join(' ').trim(), setup: setup[domain ?? ''] }
}

export function guideContact(flow: GuideFlow, service: Service) {
  const steps = questions(flow.answers, service)
  const complete = flow.step === steps.length
  const requestQuote = complete && Object.values(flow.answers).some(Boolean)
  const project = service === 'automation' ? 'automatizar meu atendimento'
    : service === 'system' ? 'desenvolver um sistema'
    : steps[0].options[flow.answers.kind ?? '']?.toLowerCase() ?? 'planejar meu site'
  const answers = steps.filter(item => item.field !== 'kind').flatMap(({ field, label, options }) => {
    const value = flow.answers[field]
    return value && options[value] ? [`• ${label} — ${options[value]}`] : []
  })
  const message = [
    requestQuote
      ? `Olá, InovaWeb! Conversei com o Pingo e gostaria de um orçamento para ${project}.`
      : `Olá, InovaWeb! Vim pelo Pingo e preciso de ajuda para ${project}.`,
    ...answers,
    requestQuote ? 'O que mais vocês precisam saber para preparar a proposta?' : 'Por onde podemos começar?',
  ].join('\n')
  return {
    complete,
    requestQuote,
    href: `https://wa.me/5516994639336?text=${encodeURIComponent(message)}`,
    placement: `pingo_${service}_${requestQuote ? 'quote' : 'direct'}`,
  }
}

function portfolioMatch(service: Service, answers: Answers) {
  const { action, goal, task, topic, priority } = answers
  if (service === 'automation') {
    if (topic === 'booking' || priority === 'faq' || answers.channel === 'messenger') {
      return { product: 'FlowChat', text: 'No Messenger, o FlowChat tira dúvidas e agenda horários.' }
    }
    return
  }
  if (service === 'system') {
    if (task === 'agenda') return { id: 'machu', text: 'Veja como o cliente consulta o roteiro antes de reservar.' }
    return
  }
  if (goal === 'event') return { id: 'mindelo', text: 'As famílias fazem a pré-inscrição online.' }
  if (action === 'book' || action === 'quote' || (goal === 'orders' && action === 'form')) {
    return { id: 'salve', text: 'O cliente pede um orçamento e agenda a limpeza pelo celular.' }
  }
  if (action === 'browse') return { id: 'mio', text: 'Veja como a agência apresenta passagens e roteiros.' }
  if (goal === 'present') return { id: 'mindelo', text: 'Veja como a escola se apresenta às famílias.' }
}

function PortfolioExample({ service, answers }: { service: Service; answers: Answers }) {
  const match = portfolioMatch(service, answers)
  if (!match) return null
  if (match.product) {
    return (
      <div className="pingo-example">
        <span><strong>Exemplo da InovaWeb · {match.product}</strong>{match.text}</span>
      </div>
    )
  }
  const project = projects.find(item => item.id === match.id)
  if (!project?.url) return null
  return (
    <a className="pingo-example" href={project.url} target="_blank" rel="noreferrer">
      <img src={project.image} width="60" height="48" alt="" />
      <span><strong>{project.name}</strong>{match.text}</span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 19 19 5M6 5h13v13" />
      </svg>
      <span className="sr-only">Abrir projeto em nova aba</span>
    </a>
  )
}

type Props = {
  service: Service
  contact: ReturnType<typeof guideContact>
  flow: GuideFlow
  onMove: (next: GuideFlow, back: boolean, finished?: boolean) => void
  onMenu: () => void
}

export function ServiceGuide({ service, flow, contact, onMove, onMenu }: Props) {
  const { step, answers, editing } = flow
  const steps = questions(answers, service)
  const current = steps[step]

  function answer(value?: string) {
    const updated = { ...answers, [current.field]: value }
    // Keep independent answers when a correction changes the branch.
    for (let index = step + 1; index < steps.length; index++) {
      const { field, options } = questions(updated, service)[index]
      const saved = updated[field]
      if (saved && !(saved in options)) delete updated[field]
    }
    const finished = !editing && step + 1 === steps.length && Object.values(updated).some(Boolean)
    onMove({ answers: updated, step: editing ? steps.length : step + 1, editing: false }, false, finished)
  }

  function back() {
    if (!editing && step === 0) return onMenu()
    onMove({ answers, step: editing ? steps.length : step - 1, editing: false }, true)
  }

  if (!current) {
    const result = { site: suggestion, system: systemSuggestion, automation: automationSuggestion }[service](answers)
    return (
      <div className="pingo-detail pingo-guide pingo-result">
        <h3 tabIndex={-1}>{result.title}</h3>
        <p>{result.text}</p>
        {result.setup && <p>{result.setup}</p>}
        <PortfolioExample service={service} answers={answers} />
        <details>
          <summary><span>Revisar respostas</span><span>Voltar à sugestão</span></summary>
          <div className="pingo-review">
            {steps.map((item, index) => (
              <button key={item.field} type="button" onClick={() => onMove({ answers, step: index, editing: true }, true)}>
                <span><small>{item.label}</small>{item.options[answers[item.field] ?? ''] ?? 'A definir'}</span>
                <span aria-hidden="true">›</span>
                <span className="sr-only">Editar</span>
              </button>
            ))}
          </div>
          <button type="button" className="pingo-more" onClick={() => onMove(firstStep, true)}>Recomeçar</button>
        </details>
        <p className="pingo-note">{contact.requestQuote
          ? 'No WhatsApp, revise suas respostas antes de enviar.'
          : 'Você pode conversar com a equipe mesmo sem ter definido os detalhes.'}</p>
      </div>
    )
  }

  return (
    <div className="pingo-detail pingo-guide">
      <h3 tabIndex={-1}><span className="sr-only">Pergunta {step + 1} de {steps.length}. </span>{current.prompt}</h3>
      {current.hint && <p className="pingo-note">{current.hint}</p>}
      <div className="pingo-answers">
        {Object.entries(current.options).map(([id, text]) => (
          <button key={id} type="button" aria-pressed={answers[current.field] === id} onClick={() => answer(id)}>
            {text}<span aria-hidden="true">{answers[current.field] === id ? '✓' : '›'}</span>
          </button>
        ))}
      </div>
      <div className="pingo-guide-actions">
        <div className="pingo-guide-nav">
          <button type="button" onClick={back}>‹ {editing ? 'Cancelar' : 'Voltar'}</button>
          <button type="button" aria-label="Pular pergunta" onClick={() => answer()}>
            <span>Pular<span className="pingo-long-label"> pergunta</span></span>
          </button>
        </div>
        {!editing && (
          <a className="pingo-more pingo-note" target="_blank" rel="noreferrer"
            href={contact.href} onClick={contactClick(contact.placement)}>
            <span><span className="pingo-long-label">Falar com a equipe no </span>WhatsApp</span>
            <span aria-hidden="true">↗</span>
            <span className="sr-only">Abrir mensagem em nova aba para revisar antes de enviar</span>
          </a>
        )}
      </div>
    </div>
  )
}
