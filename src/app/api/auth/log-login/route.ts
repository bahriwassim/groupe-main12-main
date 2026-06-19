import { NextResponse } from 'next/server';
import { createServerSupabaseClient, getSupabaseAdmin } from '@/lib/supabase-server';

export async function POST(request: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false }, { status: 401 });
    }

    const admin = getSupabaseAdmin();
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ipAddress = forwardedFor?.split(',')[0]?.trim() || null;
    const userAgent = request.headers.get('user-agent');

    const { error } = await admin.from('user_login_events').insert({
      user_id: user.id,
      email: user.email,
      user_role: user.user_metadata?.role || 'Sales',
      user_name: user.user_metadata?.name || user.email?.split('@')[0] || 'Utilisateur',
      ip_address: ipAddress,
      user_agent: userAgent,
      login_source: 'backoffice',
      logged_in_at: new Date().toISOString(),
    });

    if (error) {
      // If the migration is not applied yet, keep login working without failing.
      return NextResponse.json({ success: false, reason: error.message }, { status: 202 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur API log-login:', error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
