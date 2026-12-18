# GymMane PWA

> **Based on [GymMane](https://github.com/InlitX/GymMane) by [InlitX](https://github.com/InlitX)**

Reimplementação **Web / Progressive Web App (PWA)** 100% offline-first inspirada no projeto original em Flutter/Dart **GymMane**, adaptada para navegador mobile e desktop com React, TypeScript e Tailwind CSS.

## Créditos e Atribuição

- **Projeto Original:** [InlitX/GymMane](https://github.com/InlitX/GymMane) — *"Based on GymMane by InlitX"* (Licença **GNU GPL-3.0**, com termo adicional de atribuição da Seção 7(b)).
- **Ilustrações de Exercícios:** baseadas em *Workout Guide* por Bryl Lim e *Everkinetic*, sob licença **CC BY-SA 4.0**.
- **Tipografia:** Google Fonts / SIL Open Font License (OFL).

## Principais Recursos desta Versão PWA

- **100% Offline e Privado:** todos os treinos, rotinas, medidas, notas e registros alimentares ficam salvos localmente no navegador (`localStorage`), com exportação/restauração em JSON e CSV.
- **Mapa Corporal Interativo:** seleção visual frente/costas de grupos musculares para montar treinos e visualizar fadiga/volume semanal.
- **Sessão ao Vivo e Superséries Agrupadas:** suporte a bi-sets, tri-sets e circuitos (2 ou mais exercícios vizinhos) tanto nas **Rotinas** quanto na **Sessão ao Vivo**, com indicador de rodada, próximo exercício pendente e temporizador de descanso inteligente que inicia ao fechar cada rodada.
- **Catálogo e Programas:** 514 exercícios com animações, 13 templates de programas prontos e suporte a exercícios customizados.
- **Nutrição, Medidas e Ferramentas:** 561 alimentos, controle de hidratação, registro de peso/medidas, diário, conquistas/XP e 12 calculadoras de treino (1RM, anilhas, aquecimento, RPE, DOTS, Wilks, TDEE, etc.).
- **Multi-idioma e Temas:** Português, Inglês e Espanhol, com temas Dark, AMOLED e Light.

## Como Rodar Localmente

```bash
npm install
npm run dev
```

Para gerar o build de produção PWA:

```bash
npm run build
```

## Licença

Este projeto derivado segue os termos da **GNU General Public License v3.0 (GPL-3.0)** em conformidade com o repositório original. Consulte o arquivo [`LICENSE`](./LICENSE) para mais detalhes.
