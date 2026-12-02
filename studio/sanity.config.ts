import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {schemaTypes} from './schemaTypes'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 'z2dg2wz0'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineConfig({
  name: 'reborn-blog',
  title: 'Reborn · Blog & Notícias',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Editorial Reborn')
          .items([
            S.listItem()
              .title('Todos os Posts')
              .schemaType('post')
              .child(S.documentTypeList('post').title('Todos os Posts')),
            S.listItem()
              .title('Notícias & Bastidores')
              .child(
                S.documentList()
                  .title('Notícias & Bastidores')
                  .filter('_type == "post" && pillar == "noticias"')
              ),
            S.listItem()
              .title('Academia Reborn (Educativo)')
              .child(
                S.documentList()
                  .title('Academia Reborn (Educativo)')
                  .filter('_type == "post" && pillar == "academia"')
              ),
            S.divider(),
            S.listItem()
              .title('Autores da Equipe')
              .schemaType('author')
              .child(S.documentTypeList('author').title('Autores da Equipe')),
          ]),
    }),
  ],
  schema: {
    types: schemaTypes,
  },
})
