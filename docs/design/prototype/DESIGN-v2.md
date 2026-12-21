---
name: ConsigPort Matrix v2
version: 2
mode: dark
fonts:
  sans: Manrope
  mono: JetBrains Mono
colors:
  surface-base: '#0A0D12'
  surface: '#111319'
  surface-raised: '#11151C'
  surface-overlay: '#181E27'
  surface-container: '#1D2025'
  surface-container-high: '#272A30'
  surface-highest: '#32353B'
  on-surface: '#E1E2EA'
  text-primary: '#F4F1EA'
  text-secondary: '#94A3B8'
  text-muted: '#7C8BA1'
  border-subtle: '#1E2633'
  border-prominent: '#2D384B'
  primary: '#BAF336'
  primary-dim: '#A1D811'
  on-primary: '#0A0D12'
  secondary: '#45DFA4'
  secondary-dim: '#34D399'
  tertiary: '#93C5FD'
  error: '#FFB4AB'
  warning: '#FFD892'
radius:
  control: 4px
  card: 8px
  panel: 12px
  badge: 9999px
spacing:
  unit: 8px
  gutter-desktop: 32px
  gutter-mobile: 16px
  max-width: 1320px
---

# ConsigPort Matrix — v2

Sistema visual dos dois produtos da plataforma. Substitui a geração anterior (`#00FF66` + Inter +
cantos 0px). **Esta é a fonte da verdade: é a cópia de `SDD/themes/matrix/tokens.css` do repositório.**

## 1. Personalidade

Ferramenta financeira, não site institucional. Austera, densa, legível. Hierarquia por camada de
superfície e linha de 1px — **sem sombra pesada**. Zero ornamento: qualquer estímulo visual além do
necessário é falha.

## 2. Cor

- Fundo `#0A0D12`; cards `#111319`; elementos elevados `#11151C`; contêineres `#1D2025`.
- Borda hairline `#1E2633`; quando precisa de contraste, `#2D384B`.
- **Primário `#BAF336`** (lime) é reservado para: ação principal, estado selecionado/ativo e anel de
  foco. Nunca como cor de texto corrido.
- **Secundário `#45DFA4`** (mint) para sucesso, delta positivo e dado favorável.
- Erro `#FFB4AB`, aviso `#FFD892`, informativo `#93C5FD`.
- Texto: primário `#F4F1EA`, corpo `#E1E2EA`, secundário `#94A3B8`, muted `#7C8BA1`.
  `#56657A` está proibido (3,3:1 não passa em AA).
- Proibidos: `#00FF66`, `#00E55B`, `#101412`, `#050806` — pertencem à geração anterior.

## 3. Tipografia

- **Manrope** no corpo e nos títulos (400/600/800). **JetBrains Mono** em rótulos, códigos de
  beneficiário, protocolos, valores monetários, timestamps e nomes de evento.
- Escala: display 56–64/800, h1 40/800, h2 28/700, h3 18/600, corpo 15/400, small 13, label 11 mono
  CAPS com +0.06em.
- Números sempre com `tabular-nums`, para coluna de valores alinhar.

## 4. Espaço e grade

Grid de 8pt. Desktop: gutter 32px, largura máxima 1320px centralizada. Tablet: 24px. Mobile: 16px.
Alvo de toque mínimo 44px no mobile.

## 5. Componentes

- **Botão primário**: fundo `#BAF336`, texto `#0A0D12`, radius 4px, altura 40px (48px quando largura
  total). Hover `#C8F75A` com glow suave; ativo `scale(.985)`; desabilitado 45% de opacidade.
- **Botão secundário**: fundo `#111319`, borda 1px `#1E2633`, texto `#E1E2EA`.
- **Ghost**: sem fundo, texto `#94A3B8`, hover `#1D2025`.
- **Input**: fundo `#0A0D12`, borda 1px `#1E2633`, radius 4px, altura 44px; foco com borda primária
  e anel `0 0 0 3px rgba(186,243,54,.16)`.
- **Badge**: pill 9999px, mono 10,5px CAPS, borda e texto na cor semântica (mint sucesso, aviso, erro).
- **Card**: `#111319`, borda 1px `#1E2633`, radius 8px, padding 24px.
- **Tabela**: cabeçalho mono CAPS 10,5px sobre `#11151C`, divisórias hairline, hover `#11151C`,
  coluna de valor em mono.
- **Stepper**: número em círculo; atual com preenchimento primário, concluído com borda mint.

## 6. Layout por produto

- **ConsigPort**: apresentação (landing) separada do sistema. Landing usa hero em duas colunas com
  display grande; o sistema usa topbar + stepper e conteúdo em 760–1320px.
- **Payroll Hub**: console desktop com sidebar de 240px fixa, densidade alta (corpo 14px, linha de
  tabela 44px), KPIs no topo e faixa de log mono.

## 7. Regras de conteúdo

1. A marca se escreve **CONSIGPORT**. A grafia `CONSIGPORRT` está proibida.
2. A UI mostra apenas o que a API prova. Todo dado fictício leva o rótulo "dado de demonstração".
3. Percentil sempre acompanhado do `n` da amostra.
4. Nada de gráfico decorativo sem fonte de dados declarada.

## 8. Acessibilidade

Foco visível em todo elemento interativo (nunca `outline: none` sem substituto), contraste AA,
scrollbar visível, `role="option"` nas linhas de autocomplete, nome acessível em botão de ícone,
`prefers-reduced-motion` respeitado, checkbox de consentimento **desmarcado** por padrão.
