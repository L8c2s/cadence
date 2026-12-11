# Cadence

Organize tarefas e itens em **grupos ordenados por cor**, escolha exatamente o que fica visível em cada grupo e avance por uma **fila única e focada** onde o próximo item aparece em destaque no topo.

---

## Como funciona

- **Grupos ordenados por cor** — Crie grupos nomeados e atribua uma das 8 cores disponíveis. Os grupos são mantidos ordenados automaticamente pelo espectro de cores.
- **Filtro de visibilidade por grupo** — Ao selecionar um grupo na aba **Grupos**, todos os seus itens aparecem no mesmo tamanho para configuração, permitindo alternar rapidamente entre **Visível** e **Oculto** na fila principal.
- **Fila Principal unificada** — Reúne todos os itens marcados como visíveis em uma única lista. Apenas aqui o primeiro item da fila aparece maior para manter o foco no que vem agora.
- **Avanço automático ao concluir** — Ao clicar para marcar o item do topo como concluído, ele vai para a lista de concluídos e o próximo item assume imediatamente o destaque no topo.
- **Reordenação por arrastar e soltar** — Arraste qualquer item ativo na **Fila Principal** (inclusive o item maior do topo) para ajustar a ordem como preferir, ou clique em **Ordenar por cor** para restaurar a ordem dos grupos.
- **Salvamento local e backup JSON** — Tudo fica salvo automaticamente no navegador (`localStorage`), com opção de exportar e importar arquivos `.json` na janela **Backup**.

---

## Publicando no GitHub Pages

Este repositório já inclui o workflow [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) configurado para compilar o app com Vite (`base: './'`) e publicar a pasta `dist/`.

1. Envie este projeto para o seu repositório no GitHub (branch `main` ou `master`).
2. No GitHub, acesse **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **GitHub Actions** (não use *Deploy from a branch*, pois o navegador não consegue executar `/src/main.tsx` sem o build).
4. Caso o workflow ainda não tenha rodado após mudar a configuração, abra a aba **Actions**, selecione **Deploy to GitHub Pages** e clique em **Run workflow** (ou faça um novo push).
5. Quando o workflow finalizar com sucesso, o link ao vivo aparecerá em **Settings → Pages** e na própria execução da aba **Actions**.

---

## Rodando localmente

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev

# Gerar build de produção (pasta dist/)
npm run build
```

---

## Tecnologias

- **React 19** + **TypeScript**
- **Vite**
- **Tailwind CSS v4**
- **Motion** (animações de transição)
- **Lucide React** (ícones)
