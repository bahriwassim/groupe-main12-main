'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { Users, Activity, ShieldCheck, Clock3, RefreshCw, UserPlus, Pencil, Ban, RotateCcw, KeyRound, Search, Mail, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useRole } from '@/hooks/use-role';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';

type UserActivity = {
  id: string;
  email: string;
  name: string;
  role: string;
  businessUnits: string[];
  createdAt: string;
  lastLoginAt: string | null;
  loginCount: number;
  status: 'active' | 'disabled';
  recentLogins: Array<{
    loggedInAt: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    source?: string | null;
  }>;
  usageStats: {
    totalActions: number;
    lastActivityAt: string | null;
    inserts: number;
    updates: number;
    deletes: number;
    businessMetrics: {
      ordersCreated: number;
      ordersUpdated: number;
      packs: number;
      production: number;
    };
    mostUsedSections: Array<{
      section: string;
      count: number;
    }>;
  };
};

type UsersApiResponse = {
  users: UserActivity[];
  error?: string;
};

type UserFormValues = {
  name: string;
  email: string;
  role: string;
  password: string;
  businessUnits: string[];
};

const roleOptions = ['Admin', 'Sales', 'Planning', 'Production', 'Quality', 'Accounting'];
const businessUnitOptions = ['STD', 'SPACE', 'Sipa', 'Superb', 'Le Gourmet'];
const emptyFormValues: UserFormValues = {
  name: '',
  email: '',
  role: 'Sales',
  password: '',
  businessUnits: [],
};
const pageSize = 6;

function formatDateTime(value?: string | null) {
  if (!value) return 'Jamais';

  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatLoginSourceLabel(source?: string | null) {
  if (!source) return 'Backoffice';

  const normalized = source.trim().toLowerCase();
  if (normalized.includes('mobile')) return 'Mobile';
  if (normalized.includes('web')) return 'Web';
  if (normalized.includes('backoffice')) return 'Backoffice';

  return source;
}

function getDeviceLabel(userAgent?: string | null) {
  if (!userAgent) return 'Appareil non identifié';

  const normalized = userAgent.toLowerCase();
  if (normalized.includes('iphone') || normalized.includes('ipad') || normalized.includes('ios')) return 'iPhone / iPad';
  if (normalized.includes('android')) return 'Android';
  if (normalized.includes('windows')) return 'PC Windows';
  if (normalized.includes('mac os') || normalized.includes('macintosh')) return 'Mac';
  if (normalized.includes('linux')) return 'PC Linux';

  return 'Navigateur web';
}

export default function UsersPage() {
  const { role } = useRole();
  const { user } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'edit'>('create');
  const [selectedUser, setSelectedUser] = useState<UserActivity | null>(null);
  const [formValues, setFormValues] = useState<UserFormValues>(emptyFormValues);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const loadUsers = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = (await response.json()) as UsersApiResponse;

      if (!response.ok) {
        throw new Error(data.error || 'Chargement impossible.');
      }

      setUsers(data.users || []);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Chargement impossible.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (role === 'Admin' && user) {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [role, user]);

  const summary = useMemo(() => {
    const totalUsers = users.length;
    const activeUsers = users.filter((item) => item.status === 'active').length;
    const totalLogins = users.reduce((sum, item) => sum + item.loginCount, 0);
    const totalActions = users.reduce((sum, item) => sum + item.usageStats.totalActions, 0);

    return { totalUsers, activeUsers, totalLogins, totalActions };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return users.filter((item) => {
      const matchesRole = roleFilter === 'all' || item.role === roleFilter;
      const matchesSearch =
        !normalizedSearch ||
        item.name.toLowerCase().includes(normalizedSearch) ||
        item.email.toLowerCase().includes(normalizedSearch);

      return matchesRole && matchesSearch;
    });
  }, [users, searchTerm, roleFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize));

  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredUsers.slice(startIndex, startIndex + pageSize);
  }, [filteredUsers, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, roleFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const openCreateDialog = () => {
    setDialogMode('create');
    setSelectedUser(null);
    setFormValues(emptyFormValues);
    setDialogOpen(true);
  };

  const openEditDialog = (account: UserActivity) => {
    setDialogMode('edit');
    setSelectedUser(account);
    setFormValues({
      name: account.name,
      email: account.email,
      role: account.role,
      password: '',
      businessUnits: account.businessUnits || [],
    });
    setDialogOpen(true);
  };

  const handleDialogSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);

    try {
      const endpoint = dialogMode === 'create'
        ? '/api/admin/users'
        : `/api/admin/users/${selectedUser?.id}`;

      const method = dialogMode === 'create' ? 'POST' : 'PATCH';
      const payload: Record<string, unknown> = {
        name: formValues.name,
        email: formValues.email,
        role: formValues.role,
        businessUnits: formValues.businessUnits,
      };

      if (formValues.password.trim()) {
        payload.password = formValues.password;
      }

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Opération impossible.');
      }

      toast({
        title: dialogMode === 'create' ? 'Utilisateur créé' : 'Utilisateur modifié',
        description: dialogMode === 'create'
          ? 'Le nouveau compte a été créé avec succès.'
          : 'Les informations du compte ont été mises à jour.',
      });

      setDialogOpen(false);
      setFormValues(emptyFormValues);
      setSelectedUser(null);
      await loadUsers();
    } catch (submitError) {
      toast({
        title: 'Erreur',
        description: submitError instanceof Error ? submitError.message : 'Opération impossible.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSuspension = async (account: UserActivity) => {
    setSubmitting(true);

    try {
      const nextStatus = account.status === 'active' ? 'disabled' : 'active';
      const response = await fetch(`/api/admin/users/${account.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Action impossible.');
      }

      toast({
        title: nextStatus === 'disabled' ? 'Compte suspendu' : 'Compte réactivé',
        description: nextStatus === 'disabled'
          ? 'L’utilisateur ne pourra plus se connecter tant que la suspension est active.'
          : 'L’utilisateur peut de nouveau se connecter.',
      });

      await loadUsers();
    } catch (toggleError) {
      toast({
        title: 'Erreur',
        description: toggleError instanceof Error ? toggleError.message : 'Action impossible.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendResetEmail = async (account: UserActivity) => {
    setSubmitting(true);

    try {
      const response = await fetch(`/api/admin/users/${account.id}`, {
        method: 'POST',
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Envoi impossible.');
      }

      toast({
        title: 'Email envoyé',
        description: `Un email de réinitialisation a été envoyé à ${account.email}.`,
      });
    } catch (resetError) {
      toast({
        title: 'Erreur',
        description: resetError instanceof Error ? resetError.message : 'Envoi impossible.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteUser = async (account: UserActivity) => {
    const confirmed = window.confirm(`Supprimer définitivement le compte ${account.email} ? Cette action est irréversible.`);
    if (!confirmed) {
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/admin/users/${account.id}`, {
        method: 'DELETE',
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Suppression impossible.');
      }

      toast({
        title: 'Utilisateur supprimé',
        description: `Le compte ${account.email} a été supprimé définitivement.`,
      });

      await loadUsers();
    } catch (deleteError) {
      toast({
        title: 'Erreur',
        description: deleteError instanceof Error ? deleteError.message : 'Suppression impossible.',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Accès direct autorisé</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Le backoffice reste accessible par lien direct, sans redirection automatique.</p>
          <p>Connectez-vous avec un compte administrateur pour consulter la section utilisateurs.</p>
        </CardContent>
      </Card>
    );
  }

  if (role !== 'Admin') {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle>Accès administrateur requis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p>Cette section est réservée aux administrateurs.</p>
          <p>Votre session reste active, mais vous n’avez pas les droits pour consulter les statistiques utilisateurs.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Utilisateurs</h1>
          <p className="text-sm text-muted-foreground">
            Dernière connexion, historique de login et gestion complète des comptes utilisateurs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={openCreateDialog} className="w-fit">
            <UserPlus className="mr-2 h-4 w-4" />
            Créer un utilisateur
          </Button>
          <Button onClick={loadUsers} disabled={loading} className="w-fit" variant="outline">
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Users className="h-4 w-4" />
              Utilisateurs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{summary.totalUsers}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <ShieldCheck className="h-4 w-4" />
              Actifs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{summary.activeUsers}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock3 className="h-4 w-4" />
              Connexions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{summary.totalLogins}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Activity className="h-4 w-4" />
              Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{summary.totalActions}</p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <Card className="border-destructive/30">
          <CardContent className="pt-6 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-[1fr_220px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Rechercher par nom ou email"
                className="pl-10"
              />
            </div>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filtrer par rôle" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les rôles</SelectItem>
                {roleOptions.map((roleOption) => (
                  <SelectItem key={roleOption} value={roleOption}>
                    {roleOption}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Vue globale</TabsTrigger>
          <TabsTrigger value="logins">Historique</TabsTrigger>
          <TabsTrigger value="usage">Usage</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Card>
            <CardHeader>
              <CardTitle>Vue globale des utilisateurs</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Rôle</TableHead>
                    <TableHead>Dernière connexion</TableHead>
                    <TableHead>Connexions</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6}>Chargement...</TableCell>
                    </TableRow>
                  ) : filteredUsers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6}>Aucun utilisateur trouvé.</TableCell>
                    </TableRow>
                  ) : (
                    paginatedUsers.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="font-medium">{item.name}</div>
                          <div className="text-xs text-muted-foreground">{item.email}</div>
                          {item.businessUnits.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {item.businessUnits.map((unit) => (
                                <Badge key={`${item.id}-${unit}`} variant="outline">
                                  {unit}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>{item.role}</TableCell>
                        <TableCell>{formatDateTime(item.lastLoginAt)}</TableCell>
                        <TableCell>{item.loginCount}</TableCell>
                        <TableCell>
                          <Badge variant={item.status === 'active' ? 'default' : 'secondary'}>
                            {item.status === 'active' ? 'Actif' : 'Désactivé'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => openEditDialog(item)}>
                              <Pencil className="mr-2 h-3.5 w-3.5" />
                              Modifier
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleSendResetEmail(item)}
                              disabled={submitting}
                            >
                              <Mail className="mr-2 h-3.5 w-3.5" />
                              Reset email
                            </Button>
                            <Button
                              size="sm"
                              variant={item.status === 'active' ? 'destructive' : 'secondary'}
                              onClick={() => handleToggleSuspension(item)}
                              disabled={submitting || item.id === user.id}
                            >
                              {item.status === 'active' ? (
                                <>
                                  <Ban className="mr-2 h-3.5 w-3.5" />
                                  Suspendre
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="mr-2 h-3.5 w-3.5" />
                                  Réactiver
                                </>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDeleteUser(item)}
                              disabled={submitting || item.id === user.id}
                            >
                              <Trash2 className="mr-2 h-3.5 w-3.5" />
                              Supprimer
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>

              <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <p className="text-sm text-muted-foreground">
                  {filteredUsers.length} utilisateur(s) trouve(s), page {currentPage} / {totalPages}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Précédent
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Suivant
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logins">
          <div className="grid gap-4">
            {paginatedUsers.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-sm text-muted-foreground">Aucun utilisateur trouvé.</CardContent>
              </Card>
            ) : (
              paginatedUsers.map((item) => (
                <Card key={`${item.id}-logins`}>
                  <CardHeader>
                    <CardTitle className="text-base">{item.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {item.recentLogins.length === 0 ? (
                      <p className="text-sm text-muted-foreground">Aucun historique de connexion enregistré.</p>
                    ) : (
                      item.recentLogins.map((login, index) => (
                        <div key={`${item.id}-${index}`} className="rounded-lg border p-3 text-sm">
                          <div className="font-medium">{formatDateTime(login.loggedInAt)}</div>
                          <div className="text-muted-foreground">
                            Canal: {formatLoginSourceLabel(login.source)}
                          </div>
                          <div className="text-muted-foreground">
                            Appareil: {getDeviceLabel(login.userAgent)}
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="usage">
          <div className="grid gap-4 md:grid-cols-2">
            {paginatedUsers.length === 0 ? (
              <Card className="md:col-span-2">
                <CardContent className="pt-6 text-sm text-muted-foreground">Aucun utilisateur trouvé.</CardContent>
              </Card>
            ) : (
              paginatedUsers.map((item) => (
                <Card key={`${item.id}-usage`}>
                  <CardHeader>
                    <CardTitle className="text-base">{item.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(() => {
                      const businessMetrics = item.usageStats.businessMetrics;
                      const hasDetailedUsage =
                        businessMetrics.ordersCreated > 0 ||
                        businessMetrics.ordersUpdated > 0 ||
                        businessMetrics.packs > 0 ||
                        businessMetrics.production > 0;
                      const hasFallbackUsage =
                        item.usageStats.mostUsedSections.length > 0 ||
                        item.usageStats.totalActions > 0 ||
                        item.loginCount > 0;

                      return (
                        <>
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Activité totale</div>
                              <div className="text-2xl font-bold">{item.usageStats.totalActions}</div>
                            </div>
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Dernière activité</div>
                              <div className="text-sm font-medium">{formatDateTime(item.usageStats.lastActivityAt)}</div>
                            </div>
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Connexions</div>
                              <div className="text-2xl font-bold">{item.loginCount}</div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Commandes creees</div>
                              <div className="text-2xl font-bold">
                                {businessMetrics.ordersCreated}
                              </div>
                            </div>
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Commandes modifiees</div>
                              <div className="text-2xl font-bold">
                                {businessMetrics.ordersUpdated}
                              </div>
                            </div>
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Packs</div>
                              <div className="text-2xl font-bold">
                                {businessMetrics.packs}
                              </div>
                            </div>
                            <div className="rounded-lg border p-3">
                              <div className="text-muted-foreground">Production</div>
                              <div className="text-2xl font-bold">
                                {businessMetrics.production}
                              </div>
                            </div>
                          </div>

                          {hasDetailedUsage || hasFallbackUsage ? (
                            <div>
                              <div className="mb-2 text-sm font-medium">
                                {hasDetailedUsage ? 'Domaines les plus utilises' : 'Activite disponible'}
                              </div>
                              {item.usageStats.mostUsedSections.length === 0 ? (
                                <p className="text-sm text-muted-foreground">
                                  Activite detectee, mais aucun regroupement detaille n’est encore disponible.
                                </p>
                              ) : (
                                <div className="flex flex-wrap gap-2">
                                  {item.usageStats.mostUsedSections.map((section) => (
                                    <Badge key={`${item.id}-${section.section}`} variant="secondary">
                                      {section.section} ({section.count})
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
                              Aucune activite metier detaillee n’est encore disponible pour cet utilisateur.
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogMode === 'create' ? 'Créer un utilisateur' : 'Modifier un utilisateur'}</DialogTitle>
            <DialogDescription>
              {dialogMode === 'create'
                ? 'Créez un compte backoffice avec rôle et mot de passe.'
                : 'Modifiez les informations, le rôle ou le mot de passe du compte.'}
            </DialogDescription>
          </DialogHeader>

          <form className="space-y-4" onSubmit={handleDialogSubmit}>
            <div className="space-y-2">
              <label className="text-sm font-medium">Nom complet</label>
              <Input
                value={formValues.name}
                onChange={(event) => setFormValues((current) => ({ ...current, name: event.target.value }))}
                placeholder="Nom complet"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <Input
                type="email"
                value={formValues.email}
                onChange={(event) => setFormValues((current) => ({ ...current, email: event.target.value }))}
                placeholder="nom@essoukri.com"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Rôle</label>
              <Select
                value={formValues.role}
                onValueChange={(value) => setFormValues((current) => ({ ...current, role: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choisir un rôle" />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((roleOption) => (
                    <SelectItem key={roleOption} value={roleOption}>
                      {roleOption}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Accès marques / entités</label>
              <div className="grid grid-cols-2 gap-3 rounded-lg border p-3">
                {businessUnitOptions.map((option) => {
                  const checked = formValues.businessUnits.includes(option);

                  return (
                    <label key={option} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(nextChecked) => {
                          setFormValues((current) => ({
                            ...current,
                            businessUnits: nextChecked
                              ? [...current.businessUnits, option]
                              : current.businessUnits.filter((item) => item !== option),
                          }));
                        }}
                      />
                      <span>{option}</span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-muted-foreground">
                Une ou plusieurs options peuvent être sélectionnées.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">
                {dialogMode === 'create' ? 'Mot de passe' : 'Nouveau mot de passe'}
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="password"
                  value={formValues.password}
                  onChange={(event) => setFormValues((current) => ({ ...current, password: event.target.value }))}
                  placeholder={dialogMode === 'create' ? 'Minimum 6 caractères' : 'Laisser vide pour conserver'}
                  className="pl-10"
                  required={dialogMode === 'create'}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={submitting}>
                Annuler
              </Button>
              <Button type="submit" disabled={submitting}>
                {dialogMode === 'create' ? 'Créer le compte' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
