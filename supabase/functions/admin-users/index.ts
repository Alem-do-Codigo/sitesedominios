import { withSupabase } from 'npm:@supabase/server@1.4.1'
import { executeAdminUserAction } from '../_shared/admin-users.js'
import { assertAdmin } from '../_shared/auth.js'
import { EdgeError, errorResponse } from '../_shared/errors.js'
import { edgeFetch, jsonBody } from '../_shared/http.js'

export default {
  fetch: edgeFetch(withSupabase({ auth: 'user' }, async (req, ctx) => {
    try {
      assertAdmin(ctx.userClaims)
      const body = await jsonBody(req)
      if (body.invalid || body.tooLarge) throw new EdgeError('invalid_request', 'O pedido é inválido.')
      return Response.json(await executeAdminUserAction({
        authAdmin: ctx.supabaseAdmin.auth.admin,
        database: ctx.supabaseAdmin,
        actorId: ctx.userClaims!.id,
        input: body.value,
      }))
    } catch (error) {
      return errorResponse(error)
    }
  })),
}
