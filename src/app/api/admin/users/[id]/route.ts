import { NextResponse } from 'next/server';
import { createServerSupabaseClient, getSupabaseAdmin, getSupabaseServerAuthClient } from '@/lib/supabase-server';

const availableBusinessUnits = ['STD', 'SPACE', 'Sipa', 'Superb', 'Le Gourmet'] as const;

function sanitizeBusinessUnits(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item): item is (typeof availableBusinessUnits)[number] =>
      availableBusinessUnits.includes(item as (typeof availableBusinessUnits)[number])
    );
}

async function requireAdminAccess() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      errorResponse: NextResponse.json({ error: 'Authentification requise.' }, { status: 401 }),
    };
  }

  if (user.user_metadata?.role !== 'Admin') {
    return {
      errorResponse: NextResponse.json({ error: 'Accès réservé aux administrateurs.' }, { status: 403 }),
    };
  }

  return {
    adminUser: user,
    adminClient: getSupabaseAdmin(),
  };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const access = await requireAdminAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const { id } = await context.params;
    const body = await request.json();
    const updates: Record<string, unknown> = {};
    const userMetadata: Record<string, unknown> = {};

    if (typeof body.email === 'string' && body.email.trim()) {
      updates.email = body.email.trim().toLowerCase();
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      userMetadata.name = body.name.trim();
    }

    if (typeof body.role === 'string' && body.role.trim()) {
      userMetadata.role = body.role.trim();
    }

    if (Array.isArray(body.businessUnits)) {
      userMetadata.business_units = sanitizeBusinessUnits(body.businessUnits);
    }

    if (typeof body.password === 'string' && body.password.trim()) {
      if (body.password.trim().length < 6) {
        return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' }, { status: 400 });
      }
      updates.password = body.password.trim();
    }

    if (body.status === 'disabled' || body.status === 'active') {
      if (id === access.adminUser.id && body.status === 'disabled') {
        return NextResponse.json({ error: 'Vous ne pouvez pas suspendre votre propre compte.' }, { status: 400 });
      }

      updates.ban_duration = body.status === 'disabled' ? '876000h' : 'none';
    }

    if (Object.keys(userMetadata).length > 0) {
      updates.user_metadata = userMetadata;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Aucune modification fournie.' }, { status: 400 });
    }

    const { data, error } = await access.adminClient.auth.admin.updateUserById(id, updates);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      user: {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.name || data.user.email?.split('@')[0] || 'Utilisateur',
        role: data.user.user_metadata?.role || 'Sales',
        businessUnits: sanitizeBusinessUnits(data.user.user_metadata?.business_units),
        status: data.user.banned_until ? 'disabled' : 'active',
      },
    });
  } catch (error) {
    console.error('Erreur mise à jour utilisateur:', error);
    return NextResponse.json({ error: 'Impossible de modifier cet utilisateur.' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const access = await requireAdminAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const { id } = await context.params;
    const { data: userData, error: userError } = await access.adminClient.auth.admin.getUserById(id);
    if (userError || !userData.user?.email) {
      return NextResponse.json({ error: 'Utilisateur introuvable.' }, { status: 404 });
    }

    const authClient = getSupabaseServerAuthClient();
    const requestUrl = new URL(request.url);
    const redirectTo = `${requestUrl.origin}/reset-password`;
    const { error } = await authClient.auth.resetPasswordForEmail(userData.user.email, {
      redirectTo,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      email: userData.user.email,
    });
  } catch (error) {
    console.error('Erreur envoi reset password:', error);
    return NextResponse.json({ error: 'Impossible d’envoyer l’email de réinitialisation.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const access = await requireAdminAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const { id } = await context.params;
    if (id === access.adminUser.id) {
      return NextResponse.json({ error: 'Vous ne pouvez pas supprimer votre propre compte.' }, { status: 400 });
    }

    const { error } = await access.adminClient.auth.admin.deleteUser(id, false);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Erreur suppression utilisateur:', error);
    return NextResponse.json({ error: 'Impossible de supprimer cet utilisateur.' }, { status: 500 });
  }
}
