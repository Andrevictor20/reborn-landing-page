import {defineField, defineType} from 'sanity'

export const authorType = defineType({
  name: 'author',
  title: 'Autor da Equipe',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Nome completo',
      type: 'string',
      validation: (Rule) => Rule.required().min(2),
    }),
    defineField({
      name: 'slug',
      title: 'Identificador (slug)',
      type: 'slug',
      options: {
        source: 'name',
        maxLength: 64,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'email',
      title: 'E-mail do integrante',
      type: 'string',
      description: 'E-mail associado à conta do aluno/orientador no Sanity (uso interno).',
    }),
    defineField({
      name: 'area',
      title: 'Área na Reborn',
      type: 'string',
      options: {
        list: [
          {title: 'Orientação', value: 'Orientação'},
          {title: 'Software & IA', value: 'Software & IA'},
          {title: 'Mecânica', value: 'Mecânica'},
          {title: 'Eletrônica', value: 'Eletrônica'},
          {title: 'Gestão', value: 'Gestão'},
        ],
      },
      initialValue: 'Software & IA',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'role',
      title: 'Função / Especialidade',
      type: 'string',
      description: 'Ex.: Visão Computacional & Controle PID, Chassi Modular & CAD...',
    }),
    defineField({
      name: 'avatar',
      title: 'Foto do autor',
      type: 'image',
      options: {hotspot: true},
      fields: [
        defineField({
          name: 'alt',
          title: 'Texto alternativo',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'bio',
      title: 'Mini biografia',
      type: 'text',
      rows: 3,
      description: 'Aparece no rodapé dos artigos escritos por este integrante.',
    }),
    defineField({
      name: 'instagram',
      title: 'Instagram (opcional)',
      type: 'string',
      description: 'Ex.: @reborn.iemaslz',
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'area',
      media: 'avatar',
    },
  },
})
