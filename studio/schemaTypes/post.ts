import {defineArrayMember, defineField, defineType} from 'sanity'

export const postType = defineType({
  name: 'post',
  title: 'Post do Blog & Notícias',
  type: 'document',
  groups: [
    {name: 'editorial', title: 'Editorial', default: true},
    {name: 'content', title: 'Conteúdo'},
    {name: 'seo', title: 'Tags & SEO'},
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Título',
      type: 'string',
      group: 'editorial',
      validation: (Rule) => Rule.required().min(8).max(120),
    }),
    defineField({
      name: 'slug',
      title: 'URL do artigo (slug)',
      type: 'slug',
      group: 'editorial',
      description: 'Clique em "Generate" após digitar o título. Define /blog/<slug>.',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'featured',
      title: 'Destacar na Home e no topo do Blog?',
      type: 'boolean',
      group: 'editorial',
      initialValue: false,
      description: 'O post marcado como destaque mais recente vira o card principal na página inicial.',
    }),
    defineField({
      name: 'pillar',
      title: 'Pilar editorial',
      type: 'string',
      group: 'editorial',
      options: {
        list: [
          {title: 'Notícias & Bastidores', value: 'noticias'},
          {title: 'Academia Reborn (Educativo)', value: 'academia'},
        ],
        layout: 'radio',
      },
      initialValue: 'noticias',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Categoria',
      type: 'string',
      group: 'editorial',
      options: {
        list: [
          {title: 'Competições & Resultados', value: 'competicoes'},
          {title: 'Relatórios de Viagem', value: 'viagem'},
          {title: 'Eventos & Treinos', value: 'eventos'},
          {title: 'Guia de Competições', value: 'guia-competicoes'},
          {title: 'Robótica na Prática', value: 'robotica-pratica'},
        ],
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'level',
      title: 'Nível técnico (para artigos educativos)',
      type: 'string',
      group: 'editorial',
      hidden: ({document}) => document?.pillar !== 'academia',
      options: {
        list: [
          {title: 'Iniciante', value: 'iniciante'},
          {title: 'Intermediário', value: 'intermediario'},
          {title: 'Avançado', value: 'avancado'},
        ],
        layout: 'radio',
      },
    }),
    defineField({
      name: 'publishedAt',
      title: 'Data de publicação',
      type: 'datetime',
      group: 'editorial',
      initialValue: () => new Date().toISOString(),
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'author',
      title: 'Autor(a)',
      type: 'reference',
      group: 'editorial',
      to: [{type: 'author'}],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'excerpt',
      title: 'Resumo curto',
      type: 'text',
      rows: 3,
      group: 'editorial',
      description: 'Aparece nos cards do site e na prévia do WhatsApp/Instagram (ideal: 120 a 220 caracteres).',
      validation: (Rule) => Rule.required().min(30).max(280),
    }),
    defineField({
      name: 'coverImage',
      title: 'Imagem de capa',
      type: 'image',
      group: 'editorial',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          title: 'Descrição da imagem (acessibilidade)',
          type: 'string',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'caption',
          title: 'Crédito / legenda (opcional)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'body',
      title: 'Corpo do artigo',
      type: 'array',
      group: 'content',
      of: [
        defineArrayMember({
          type: 'block',
          styles: [
            {title: 'Parágrafo', value: 'normal'},
            {title: 'Título de seção (H2)', value: 'h2'},
            {title: 'Subtítulo (H3)', value: 'h3'},
            {title: 'Citação', value: 'blockquote'},
          ],
          marks: {
            decorators: [
              {title: 'Negrito', value: 'strong'},
              {title: 'Itálico', value: 'em'},
              {title: 'Código inline', value: 'code'},
            ],
            annotations: [
              {
                name: 'link',
                type: 'object',
                title: 'Link externo',
                fields: [
                  {
                    name: 'href',
                    type: 'url',
                    title: 'URL (https://...)',
                    validation: (Rule) =>
                      Rule.uri({
                        scheme: ['https', 'http', 'mailto'],
                      }),
                  },
                ],
              },
            ],
          },
        }),
        defineArrayMember({
          type: 'image',
          title: 'Foto no corpo do texto',
          options: {hotspot: true},
          fields: [
            {name: 'alt', type: 'string', title: 'Texto alternativo', validation: (Rule) => Rule.required()},
            {name: 'caption', type: 'string', title: 'Legenda'},
          ],
        }),
        defineArrayMember({
          name: 'gallery',
          title: 'Galeria de fotos',
          type: 'object',
          fields: [
            {
              name: 'images',
              title: 'Fotos',
              type: 'array',
              of: [
                {
                  type: 'image',
                  options: {hotspot: true},
                  fields: [
                    {name: 'alt', type: 'string', title: 'Texto alternativo'},
                    {name: 'caption', type: 'string', title: 'Legenda'},
                  ],
                },
              ],
              validation: (Rule) => Rule.min(2).max(12),
            },
            {
              name: 'caption',
              title: 'Legenda geral da galeria (opcional)',
              type: 'string',
            },
          ],
          preview: {
            select: {caption: 'caption', images: 'images'},
            prepare({caption, images}) {
              const count = Array.isArray(images) ? images.length : 0
              return {
                title: caption || 'Galeria de fotos',
                subtitle: `${count} foto(s)`,
              }
            },
          },
        }),
        defineArrayMember({
          name: 'instagramEmbed',
          title: 'Post ou Reel do Instagram',
          type: 'object',
          fields: [
            {
              name: 'url',
              title: 'Link do post ou Reel do Instagram',
              type: 'url',
              description: 'Cole o link direto, ex.: https://www.instagram.com/reborn.iemaslz/p/Df9zCrZm1PB/ ou /reel/...',
              validation: (Rule) =>
                Rule.required().custom((value) => {
                  if (typeof value !== 'string') return 'Cole a URL do Instagram.'
                  return /instagram\.com\/(?:[^/]+\/)?(?:p|reel|tv)\/[A-Za-z0-9_-]+/i.test(value)
                    ? true
                    : 'Use um link válido de post (/p/...) ou Reel (/reel/...) do Instagram.'
                }),
            },
            {
              name: 'caption',
              title: 'Legenda de contexto no artigo (opcional)',
              type: 'string',
            },
          ],
          preview: {
            select: {url: 'url', caption: 'caption'},
            prepare({url, caption}) {
              return {
                title: caption || 'Embed do Instagram',
                subtitle: url || 'Cole o link do Instagram',
              }
            },
          },
        }),
        defineArrayMember({
          name: 'youtubeEmbed',
          title: 'Vídeo do YouTube',
          type: 'object',
          fields: [
            {
              name: 'url',
              title: 'Link do YouTube',
              type: 'url',
              description: 'Ex.: https://www.youtube.com/watch?v=... ou https://youtu.be/...',
              validation: (Rule) => Rule.required(),
            },
            {
              name: 'caption',
              title: 'Legenda do vídeo (opcional)',
              type: 'string',
            },
          ],
          preview: {
            select: {url: 'url', caption: 'caption'},
            prepare({url, caption}) {
              return {
                title: caption || 'Vídeo do YouTube',
                subtitle: url,
              }
            },
          },
        }),
        defineArrayMember({
          name: 'videoFile',
          title: 'Vídeo curto (upload MP4/WebM)',
          type: 'object',
          fields: [
            {
              name: 'video',
              title: 'Arquivo de vídeo',
              type: 'file',
              options: {accept: 'video/mp4,video/webm'},
              validation: (Rule) => Rule.required(),
            },
            {
              name: 'poster',
              title: 'Capa do vídeo (opcional)',
              type: 'image',
            },
            {
              name: 'caption',
              title: 'Legenda do vídeo (opcional)',
              type: 'string',
            },
          ],
          preview: {
            select: {caption: 'caption'},
            prepare({caption}) {
              return {
                title: caption || 'Vídeo enviado',
                subtitle: 'Arquivo MP4/WebM',
              }
            },
          },
        }),
        defineArrayMember({
          name: 'callout',
          title: 'Caixa de destaque (Dica / Regra / Placar)',
          type: 'object',
          fields: [
            {
              name: 'tone',
              title: 'Estilo da caixa',
              type: 'string',
              options: {
                list: [
                  {title: 'Dica de Bancada', value: 'dica'},
                  {title: 'Regra da Arena', value: 'regra'},
                  {title: 'Placar / Resultado', value: 'resultado'},
                  {title: 'Atenção técnica', value: 'atencao'},
                ],
              },
              initialValue: 'dica',
            },
            {name: 'title', type: 'string', title: 'Título da caixa', validation: (Rule) => Rule.required()},
            {name: 'text', type: 'text', rows: 4, title: 'Texto', validation: (Rule) => Rule.required()},
          ],
          preview: {
            select: {title: 'title', tone: 'tone'},
            prepare({title, tone}) {
              return {
                title: title || 'Caixa de destaque',
                subtitle: `Tipo: ${tone || 'dica'}`,
              }
            },
          },
        }),
        defineArrayMember({
          name: 'codeBlock',
          title: 'Bloco de código (Arduino, Python, C++)',
          type: 'object',
          fields: [
            {
              name: 'filename',
              title: 'Nome do arquivo (opcional)',
              type: 'string',
              description: 'Ex.: pid_controller.py ou seguidor_linha.ino',
            },
            {
              name: 'language',
              title: 'Linguagem',
              type: 'string',
              options: {
                list: [
                  {title: 'Python', value: 'python'},
                  {title: 'C++ / Arduino', value: 'cpp'},
                  {title: 'JavaScript', value: 'javascript'},
                  {title: 'Terminal / Bash', value: 'bash'},
                  {title: 'Texto / Pseudocódigo', value: 'text'},
                ],
              },
              initialValue: 'python',
            },
            {
              name: 'code',
              title: 'Código',
              type: 'text',
              rows: 10,
              validation: (Rule) => Rule.required(),
            },
          ],
          preview: {
            select: {filename: 'filename', language: 'language'},
            prepare({filename, language}) {
              return {
                title: filename || 'Bloco de código',
                subtitle: (language || 'text').toUpperCase(),
              }
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'tags',
      title: 'Tags',
      type: 'array',
      group: 'seo',
      of: [{type: 'string'}],
      options: {layout: 'tags'},
      description: 'Ex.: FIRA 2026, Visão Computacional, PID, Conde PB',
    }),
  ],
  orderings: [
    {
      title: 'Mais recentes primeiro',
      name: 'publishedAtDesc',
      by: [{field: 'publishedAt', direction: 'desc'}],
    },
  ],
  preview: {
    select: {
      title: 'title',
      author: 'author.name',
      category: 'category',
      media: 'coverImage',
    },
    prepare({title, author, category, media}) {
      return {
        title,
        subtitle: [category, author].filter(Boolean).join(' · '),
        media,
      }
    },
  },
})
