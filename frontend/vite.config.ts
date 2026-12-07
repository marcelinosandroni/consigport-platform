import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import rsc from '@vitejs/plugin-rsc'
import { nitro } from 'nitro/vite'
import { defineConfig } from 'vite'

// A stack roda em dois lugares: no Docker (imagem de produção, `vite preview`)
// e na Vercel. Na Vercel o build recebe VERCEL=1 e o Nitro assume o request
// handler do RSC, emitindo a Build Output API (.vercel/output). Fora da Vercel
// o handler padrão do plugin continua dono do servidor — o caminho do Docker,
// do preview local e do CI não muda em nada.
const isVercel = process.env.VERCEL === '1'

export default defineConfig({
  plugins: [
    // No build da Vercel o Nitro entra como plugin do Vite: com o preset
    // `vercel` ele emite .vercel/output, que a plataforma deploya nativamente.
    ...(isVercel ? [nitro()] : []),

    rsc(
      // Na Vercel o Nitro é o servidor: `serverHandler: false` entrega o
      // request handler a ele e `entries` aponta os entrypoints rsc/ssr (o
      // atalho dos `rollupOptions.input` que o modo não-Vercel usa).
      isVercel
        ? {
            serverHandler: false,
            entries: {
              ssr: './src/framework/entry.ssr.tsx',
              rsc: './src/framework/entry.rsc.tsx',
            },
          }
        : {
            // `entries` option is only a shorthand for specifying each `rollupOptions.input` below
            // > entries: { rsc, ssr, client },
            //
            // By default, the plugin sets up a request handler based on the default export of
            // the `rsc` environment's `rollupOptions.input.index`.
            // This can be disabled when setting up your own server handler, e.g. `@cloudflare/vite-plugin`.
            // > serverHandler: false
          },
    ),

    // use any of react plugins https://github.com/vitejs/plugin-react
    // to enable client component HMR
    react(),

    // Tailwind CSS 4 reads the design tokens from src/theme.css.
    tailwindcss(),

    // use https://github.com/antfu-collective/vite-plugin-inspect
    // to understand internal transforms required by RSC.
    // import("vite-plugin-inspect").then(m => m.default()),
  ],

  // O servidor de produção (`vite preview`, caminho do Docker) roda atrás do
  // Caddy: o Host chega como consigport.dev.marcelinosandroni.com. Sem
  // `allowedHosts` o preview responde 403. Porta 80 casa com o mapeamento.
  preview: {
    port: 80,
    host: '0.0.0.0',
    allowedHosts: true,
  },

  environments: isVercel
    ? // No preset vercel do Nitro o bundle do cliente é servido pelo handler
      // dele: só o input do client é declarado aqui (rsc/ssr vão em `entries`).
      {
        client: {
          build: {
            rollupOptions: {
              input: {
                index: './src/framework/entry.browser.tsx',
              },
            },
          },
        },
      }
    : // specify entry point for each environment.
      // (currently the plugin assumes `rollupOptions.input.index` for some features.)
      {
        // `rsc` environment loads modules with `react-server` condition.
        // this environment is responsible for:
        // - RSC stream serialization (React VDOM -> RSC stream)
        // - server functions handling
        rsc: {
          build: {
            rollupOptions: {
              input: {
                index: './src/framework/entry.rsc.tsx',
              },
            },
          },
        },

        // `ssr` environment loads modules without `react-server` condition.
        // this environment is responsible for:
        // - RSC stream deserialization (RSC stream -> React VDOM)
        // - traditional SSR (React VDOM -> HTML string/stream)
        ssr: {
          build: {
            rollupOptions: {
              input: {
                index: './src/framework/entry.ssr.tsx',
              },
            },
          },
        },

        // client environment is used for hydration and client-side rendering
        // this environment is responsible for:
        // - RSC stream deserialization (RSC stream -> React VDOM)
        // - traditional CSR (React VDOM -> HTML string mount/hydration)
        // - refetch and re-render RSC
        // - calling server functions
        client: {
          build: {
            rollupOptions: {
              input: {
                index: './src/framework/entry.browser.tsx',
              },
            },
          },
        },
      },
})