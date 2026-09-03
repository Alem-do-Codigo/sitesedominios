import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { EdgeError, errorResponse } from '../_shared/errors.js'
import { edgeFetch, jsonBody } from '../_shared/http.js'
import { assertUuid } from '../_shared/names.js'
import { rollbackProject } from '../_shared/publish-core.js'
import { publicationDependencies } from '../_shared/publication.js'

export default {
  fetch: edgeFetch(withSupabase<any>({ auth: 'user' }, async (req, ctx) => {
    try {
      if (!ctx.userClaims) throw new EdgeError('unauthorized', 'Autenticação necessária.', 401)
      const body = await jsonBody(req)
      if (body.invalid || body.tooLarge) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      const projectId = assertUuid(body.value?.projectId, 'projectId')
      const deploymentId = assertUuid(body.value?.deploymentId, 'deploymentId')
      return Response.json(await rollbackProject({ projectId, deploymentId, actorId: ctx.userClaims.id, claims: ctx.userClaims, deps: publicationDependencies(ctx) }))
    } catch (error) {
      return errorResponse(error)
    }
  })),
}
