import { NextResponse } from 'next/server';
import { createServerSupabaseClient, getSupabaseAdmin } from '@/lib/supabase-server';

type LoginEventRow = {
  user_id: string;
  logged_in_at: string;
  ip_address?: string | null;
  user_agent?: string | null;
  login_source?: string | null;
};

type AuditLogRow = {
  user_id: string | null;
  table_name: string;
  action: string;
  created_at: string;
};

type UsageCategory = {
  label: string;
  count: number;
};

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

function toFriendlySourceLabel(source?: string | null) {
  if (!source) return 'Backoffice';

  const normalized = source.trim().toLowerCase();
  if (normalized.includes('mobile')) return 'Mobile';
  if (normalized.includes('web')) return 'Web';
  if (normalized.includes('backoffice')) return 'Backoffice';

  return source;
}

function normalizeTableName(tableName?: string | null) {
  return (tableName || '').trim().toLowerCase();
}

function toFriendlyTableLabel(tableName?: string | null) {
  const normalized = normalizeTableName(tableName);

  const labels: Record<string, string> = {
    orders: 'Commandes',
    order_items: 'Lignes de commande',
    order_modifications: 'Modifications commande',
    order_status_history: 'Statuts commande',
    order_quality_details: 'Qualite commande',
    packs: 'Packs',
    pack_items: 'Composition packs',
    production_orders: 'Ordres de fabrication',
    production_order_items: 'Articles fabrication',
    production_validations: 'Validations fabrication',
    products: 'Produits',
    product_categories: 'Categories produits',
    sub_categories: 'Sous-categories',
    customers: 'Clients',
    user_login_events: 'Connexions',
  };

  return labels[normalized] || tableName || 'Autres actions';
}

function buildBusinessUsage(userAudits: AuditLogRow[]) {
  const orderCreatedTables = new Set(['orders']);
  const orderUpdatedTables = new Set(['orders', 'order_items', 'order_modifications', 'order_status_history', 'order_quality_details']);
  const packTables = new Set(['packs', 'pack_items']);
  const productionTables = new Set(['production_orders', 'production_order_items', 'production_validations']);
  const productTables = new Set(['products', 'product_categories', 'sub_categories']);
  const customerTables = new Set(['customers']);

  const byCategory = userAudits.reduce<Record<string, number>>((acc, entry) => {
    const tableName = normalizeTableName(entry.table_name);

    if (orderCreatedTables.has(tableName) && entry.action === 'INSERT') {
      acc['Commandes creees'] = (acc['Commandes creees'] || 0) + 1;
    }

    if (orderUpdatedTables.has(tableName) && entry.action !== 'INSERT') {
      acc['Commandes modifiees'] = (acc['Commandes modifiees'] || 0) + 1;
    }

    if (packTables.has(tableName)) {
      acc['Packs'] = (acc['Packs'] || 0) + 1;
    }

    if (productionTables.has(tableName)) {
      acc['Production'] = (acc['Production'] || 0) + 1;
    }

    if (productTables.has(tableName)) {
      acc['Catalogue'] = (acc['Catalogue'] || 0) + 1;
    }

    if (customerTables.has(tableName)) {
      acc['Clients'] = (acc['Clients'] || 0) + 1;
    }

    return acc;
  }, {});

  const rankedCategories: UsageCategory[] = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => ({ label, count }));

  return {
    ordersCreated: byCategory['Commandes creees'] || 0,
    ordersUpdated: byCategory['Commandes modifiees'] || 0,
    packs: byCategory['Packs'] || 0,
    production: byCategory['Production'] || 0,
    topCategories: rankedCategories.slice(0, 4),
  };
}

function buildFallbackUsageSections(
  userAudits: AuditLogRow[],
  activityBySource: Record<string, number>
) {
  if (userAudits.length > 0) {
    return Object.entries(
      userAudits.reduce<Record<string, number>>((acc, entry) => {
        const label = toFriendlyTableLabel(entry.table_name);
        acc[label] = (acc[label] || 0) + 1;
        return acc;
      }, {})
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([section, count]) => ({ section, count }));
  }

  return Object.entries(activityBySource)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([section, count]) => ({ section, count }));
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

async function listAllUsers(adminClient: ReturnType<typeof getSupabaseAdmin>) {
  const users: any[] = [];
  let page = 1;
  const perPage = 200;

  while (true) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage });
    if (error) {
      throw error;
    }

    users.push(...data.users);
    if (data.users.length < perPage) {
      break;
    }
    page += 1;
  }

  return users;
}

async function buildUsersPayload(adminClient: ReturnType<typeof getSupabaseAdmin>) {
  const users = await listAllUsers(adminClient);

  const { data: loginEventsData, error: loginEventsError } = await adminClient
    .from('user_login_events')
    .select('user_id, logged_in_at, ip_address, user_agent, login_source')
    .order('logged_in_at', { ascending: false })
    .limit(1000);

  const { data: auditLogsData, error: auditLogsError } = await adminClient
    .from('audit_logs')
    .select('user_id, table_name, action, created_at')
    .order('created_at', { ascending: false })
    .limit(5000);

  const loginEvents = loginEventsError ? [] : ((loginEventsData || []) as LoginEventRow[]);
  const auditLogs = auditLogsError ? [] : ((auditLogsData || []) as AuditLogRow[]);

  const loginEventsByUser = new Map<string, LoginEventRow[]>();
  loginEvents.forEach((event) => {
    const existing = loginEventsByUser.get(event.user_id) || [];
    existing.push(event);
    loginEventsByUser.set(event.user_id, existing);
  });

  const auditLogsByUser = new Map<string, AuditLogRow[]>();
  auditLogs.forEach((log) => {
    if (!log.user_id) return;
    const existing = auditLogsByUser.get(log.user_id) || [];
    existing.push(log);
    auditLogsByUser.set(log.user_id, existing);
  });

  const payload = users.map((listedUser) => {
    const userId = listedUser.id;
    const userLogins = loginEventsByUser.get(userId) || [];
    const userAudits = auditLogsByUser.get(userId) || [];
    const hasAuditActivity = userAudits.length > 0;
    const businessUsage = buildBusinessUsage(userAudits);
    const activityBySource = userLogins.reduce<Record<string, number>>((acc, entry) => {
      const sourceLabel = toFriendlySourceLabel(entry.login_source);
      acc[sourceLabel] = (acc[sourceLabel] || 0) + 1;
      return acc;
    }, {});

    const mostUsedSections = (
      businessUsage.topCategories.length > 0
        ? businessUsage.topCategories.map((item) => ({ section: item.label, count: item.count }))
        : buildFallbackUsageSections(userAudits, activityBySource)
    ).slice(0, 4);

    return {
      id: userId,
      email: listedUser.email || '',
      name: listedUser.user_metadata?.name || listedUser.email?.split('@')[0] || 'Utilisateur',
      role: listedUser.user_metadata?.role || 'Sales',
      businessUnits: sanitizeBusinessUnits(listedUser.user_metadata?.business_units),
      createdAt: listedUser.created_at,
      lastLoginAt: listedUser.last_sign_in_at || userLogins[0]?.logged_in_at || null,
      loginCount: userLogins.length,
      status: listedUser.banned_until ? 'disabled' : 'active',
      recentLogins: userLogins.slice(0, 5).map((event) => ({
        loggedInAt: event.logged_in_at,
        ipAddress: event.ip_address,
        userAgent: event.user_agent,
        source: toFriendlySourceLabel(event.login_source),
      })),
      usageStats: {
        totalActions: userAudits.length + userLogins.length,
        lastActivityAt: userAudits[0]?.created_at || userLogins[0]?.logged_in_at || listedUser.last_sign_in_at || null,
        inserts: userAudits.filter((entry) => entry.action === 'INSERT').length,
        updates: userAudits.filter((entry) => entry.action === 'UPDATE').length,
        deletes: userAudits.filter((entry) => entry.action === 'DELETE').length,
        businessMetrics: {
          ordersCreated: businessUsage.ordersCreated,
          ordersUpdated: businessUsage.ordersUpdated,
          packs: businessUsage.packs,
          production: businessUsage.production,
        },
        mostUsedSections,
      },
    };
  });

  return {
    users: payload,
    meta: {
      loginHistoryEnabled: !loginEventsError,
      auditLogsEnabled: !auditLogsError,
    },
  };
}

export async function GET() {
  try {
    const access = await requireAdminAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const payload = await buildUsersPayload(access.adminClient);
    return NextResponse.json(payload);
  } catch (error) {
    console.error('Erreur API admin/users:', error);
    return NextResponse.json({ error: 'Impossible de charger les utilisateurs.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const access = await requireAdminAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = typeof body.role === 'string' ? body.role : 'Sales';
    const businessUnits = sanitizeBusinessUnits(body.businessUnits);

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Nom, email et mot de passe sont obligatoires.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' }, { status: 400 });
    }

    const { data, error } = await access.adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        role,
        business_units: businessUnits,
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      user: {
        id: data.user?.id,
        email: data.user?.email,
        name,
        role,
        businessUnits,
      },
    });
  } catch (error) {
    console.error('Erreur création utilisateur:', error);
    return NextResponse.json({ error: 'Impossible de créer le compte utilisateur.' }, { status: 500 });
  }
}
