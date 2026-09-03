import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { assertAdmin, validateInvite } from '../_shared/auth.js'
import { EdgeError, errorResponse } from '../_shared/errors.js'
import { edgeFetch, jsonBody } from '../_shared/http.js'

export default {
  fetch: edgeFetch(withSupabase<any>({ auth: 'user' }, async (req, ctx) => {
    try {
      assertAdmin(ctx.userClaims)
      const body = await jsonBody(req)
      if (body.invalid || body.tooLarge) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      const input = validateInvite(body.value)
      const { data: invited, error: inviteError } = await ctx.supabaseAdmin.auth.admin.inviteUserByEmail(input.email, { data: { full_name: input.fullName } })
      if (inviteError || !invited.user) throw new EdgeError('invite_failed', 'Não foi possível enviar o convite.', 502)
      try {
        const { error: roleError } = await ctx.supabaseAdmin.auth.admin.updateUserById(invited.user.id, { app_metadata: { role: 'client' } })
        if (roleError) throw roleError
        const { data: project, error: projectError } = await ctx.supabaseAdmin.from('projects').insert({ user_id: invited.user.id, title: input.siteTitle }).select('id,title').single()
        if (projectError) throw projectError
        return Response.json({ userId: invited.user.id, project })
      } catch {
        await ctx.supabaseAdmin.auth.admin.deleteUser(invited.user.id)
        throw new EdgeError('project_creation_failed', 'Não foi possível criar o projecto; o convite foi removido.', 500)
      }
    } catch (error) {
      return errorResponse(error)
    }
  })),
}
