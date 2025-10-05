import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';
import { corsHeaders } from '../_shared/cors.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Verify the requesting user is a cafe owner
    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Check if user is cafe owner
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('role, cafe_id')
      .eq('user_id', user.id)
      .single();

    if (profile?.role !== 'cafe_owner' || !profile.cafe_id) {
      return new Response(JSON.stringify({ error: 'Only cafe owners can create staff' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Get cafe name
    const { data: cafe } = await supabaseAdmin
      .from('cafes')
      .select('name')
      .eq('id', profile.cafe_id)
      .single();

    if (!cafe) {
      return new Response(JSON.stringify({ error: 'Cafe not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { staffName, staffId, password } = await req.json();

    if (!staffName || !staffId || !password) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Generate email: staffId@cafeName.narvedatech
    const cafeName = cafe.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const email = `${staffId}@${cafeName}.narvedatech`;

    // Create the staff user
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        staff_name: staffName,
        staff_id: staffId
      }
    });

    if (createError) {
      return new Response(JSON.stringify({ error: createError.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Update the profile with cafe_id and role
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({
        cafe_id: profile.cafe_id,
        role: 'staff'
      })
      .eq('user_id', newUser.user.id);

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        email,
        staff: {
          id: newUser.user.id,
          email,
          staff_name: staffName,
          staff_id: staffId
        }
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
