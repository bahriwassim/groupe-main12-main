'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Preloader, usePreloader } from '@/components/preloader';
import { useToast } from '@/hooks/use-toast';
import productPhoto from '../../485651765_690215076909935_2216758146060933195_n.jpg';
import {
  ArrowRight,
  Award,
  CakeSlice,
  Check,
  ChefHat,
  Clock3,
  Crown,
  Facebook,
  Flame,
  Gift,
  Gem,
  HeartHandshake,
  Instagram,
  MapPin,
  Phone,
  Plus,
  ShoppingBag,
  Sparkles,
  Utensils,
  Wheat,
} from 'lucide-react';

const eventServices = [
  {
    title: 'Dîners d\'Exception',
    description: 'Une gastronomie raffinée servie avec élégance pour vos soirées privées, buffets premium et événements de prestige.',
    image: 'https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?q=80&w=2070&auto=format&fit=crop',
    icon: Utensils,
    features: ['Service à table premium', 'Menu sur mesure', 'Décoration soignée']
  },
  {
    title: 'Bars à Desserts',
    description: 'Des stands gourmands autour des macarons, mini pâtisseries et créations salées pour sublimer vos réceptions.',
    image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?q=80&w=1964&auto=format&fit=crop',
    icon: CakeSlice,
    features: ['Macarons assortis', 'Mignardises premium', 'Présentation élégante']
  },
  {
    title: 'Buffets Petit Déjeuner',
    description: 'Viennoiseries, pains spéciaux, gourmandises salées et douceurs artisanales pour un accueil généreux et raffiné.',
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=2070&auto=format&fit=crop',
    icon: Wheat,
    features: ['Viennoiseries maison', 'Produits salés', 'Formule entreprise']
  }
];

const signatureCollections = [
  {
    name: 'Collection Signature',
    subtitle: 'Entremets raffinés et finitions couture',
    price: 'A partir de 34 DT',
    description:
      'Des créations premium pour réceptions, anniversaires et événements élégants, avec textures fines et décors soignés.',
    tags: ['Vanille de Madagascar', 'Praliné maison', 'Glaçage miroir'],
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1989&auto=format&fit=crop',
  },
  {
    name: 'Pâtisserie Fine',
    subtitle: 'Sélection individuelle prête à offrir',
    price: 'A partir de 4,5 DT',
    description:
      'Tartelettes, cheesecakes, éclairs et pièces signatures pensés pour la vente en ligne et la dégustation haut de gamme.',
    tags: ['Portions individuelles', 'Design premium', 'Fabrication du jour'],
    image: 'https://images.unsplash.com/photo-1483695028939-5bb13f8648b0?q=80&w=2070&auto=format&fit=crop',
  },
  {
    name: 'Coffrets Cadeaux',
    subtitle: 'Assortiments délicats pour cadeaux et entreprises',
    price: 'A partir de 49 DT',
    description:
      'Des coffrets de douceurs sélectionnées pour remercier, célébrer ou valoriser votre image avec élégance.',
    tags: ['Corporate gifting', 'Personnalisation', 'Livraison soignée'],
    image: 'https://images.unsplash.com/photo-1519869325930-281384150729?q=80&w=2070&auto=format&fit=crop',
  },
];

const bestSellers = [
  {
    name: 'Entremet Royal Pistache',
    category: 'Meilleure vente',
    price: '36 DT',
    oldPrice: '42 DT',
    badge: '-15%',
    delivery: 'Livraison 24h',
    image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1989&auto=format&fit=crop',
    description: 'Mousse légère, cœur fondant et finition brillante pour une présentation luxe.',
  },
  {
    name: 'Éclair Signature Vanille',
    category: 'Best seller',
    price: '6.5 DT',
    oldPrice: '8 DT',
    badge: 'Promo',
    delivery: 'Retrait rapide',
    image: 'https://images.unsplash.com/photo-1483695028939-5bb13f8648b0?q=80&w=2070&auto=format&fit=crop',
    description: 'Une pièce premium pensée pour la gourmandise raffinée et le plaisir visuel.',
  },
  {
    name: 'Tartelette Fruits Précieux',
    category: 'Selection luxe',
    price: '8.9 DT',
    oldPrice: '10.5 DT',
    badge: 'Populaire',
    delivery: 'Livraison premium',
    image: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?q=80&w=2070&auto=format&fit=crop',
    description: 'Fond croustillant, crème fine et fruits soigneusement dressés à la main.',
  },
];

export default function LandingPage() {
  const [isDataLoading, setIsDataLoading] = useState(true);
  const { progress, completeLoading } = usePreloader(isDataLoading);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const { toast } = useToast();
  const purchaseHref = '#contact';

  const handleAddToCart = (productName: string) => {
    setCartCount((current) => current + 1);
    toast({
      title: 'Ajout au panier',
      description: `${productName} a été ajouté à votre sélection premium.`,
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsDataLoading(false);
      completeLoading();
    }, 1600);

    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    window.addEventListener('scroll', handleScroll);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [completeLoading]);

  if (isDataLoading) {
    return <Preloader progress={progress} message="Préparation de la vitrine Essoukri..." />;
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#fffdf8_0%,#fff8ee_42%,#fffdf9_100%)] text-stone-900">
      <nav
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'border-b border-amber-200/70 bg-white/88 py-3 shadow-[0_12px_30px_rgba(120,53,15,0.08)] backdrop-blur-xl'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="#accueil" className="flex items-center gap-3">
            <Image
              src="/assets/logo-essoukri.jpg"
              alt="Essoukri Artisans Patissiers"
              width={60}
              height={60}
              className="rounded-2xl border border-amber-200/80 shadow-md"
            />
            <div>
              <p className="font-headline text-lg font-bold tracking-[0.18em] text-amber-950">ESSOUKRI</p>
              <p className="text-xs uppercase tracking-[0.3em] text-amber-700/80">Patisserie Fine</p>
            </div>
          </a>

          <div className="hidden items-center gap-8 md:flex">
            <a href="#accueil" className="text-sm font-medium text-stone-700 transition-colors hover:text-amber-700">
              Accueil
            </a>
            <a href="#groupe" className="text-sm font-medium text-stone-700 transition-colors hover:text-amber-700">
              Le Groupe
            </a>
            <a href="#services" className="text-sm font-medium text-stone-700 transition-colors hover:text-amber-700">
              Services
            </a>
            <a href="#boutique" className="text-sm font-medium text-stone-700 transition-colors hover:text-amber-700">
              Boutique
            </a>
            <a href="#collections" className="text-sm font-medium text-stone-700 transition-colors hover:text-amber-700">
              Collections
            </a>
            <a href="#contact" className="text-sm font-medium text-stone-700 transition-colors hover:text-amber-700">
              Contact
            </a>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/85 px-4 py-2 text-sm font-medium text-amber-950 shadow-sm backdrop-blur"
            >
              <ShoppingBag className="h-4 w-4" />
              Panier
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-amber-700 px-2 text-xs text-white">
                {cartCount}
              </span>
            </button>
            <a href={purchaseHref}>
              <Button className="rounded-full bg-amber-700 px-6 text-white shadow-lg shadow-amber-900/20 transition hover:bg-amber-800">
                Passer commande
              </Button>
            </a>
          </div>
        </div>
      </nav>

      <section id="accueil" className="relative overflow-hidden px-4 pb-20 pt-32 sm:px-6 lg:px-8">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(251,191,36,0.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(120,53,15,0.15),transparent_34%)]" />
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-4 py-2 text-sm text-amber-900 shadow-sm backdrop-blur">
              <Sparkles className="h-4 w-4 text-amber-600" />
              Maison premium depuis 1955
            </div>

            <h1 className="font-headline text-5xl font-bold leading-tight text-amber-950 sm:text-6xl xl:text-7xl">
              L'Excellence de l'Art de Vivre par le Groupe Essoukri.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-8 text-stone-700 sm:text-xl">
              De la pâtisserie de luxe aux réceptions d'exception, nous créons des moments inoubliables. Découvrez nos services traiteur, nos bars à desserts et notre savoir-faire artisanal unique.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <div className="rounded-full border border-amber-200 bg-white px-4 py-2 text-sm text-stone-700 shadow-sm">
                Pâtisserie de Luxe
              </div>
              <div className="rounded-full border border-amber-200 bg-white px-4 py-2 text-sm text-stone-700 shadow-sm">
                Dîners d'Exception
              </div>
              <div className="rounded-full border border-amber-200 bg-white px-4 py-2 text-sm text-stone-700 shadow-sm">
                Bars à Desserts & Buffets
              </div>
            </div>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <a href="#services">
                <Button size="lg" className="h-14 rounded-full bg-amber-700 px-8 text-base text-white hover:bg-amber-800">
                  Découvrir nos services
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </a>
              <a href="#boutique">
                <Button
                  size="lg"
                  variant="outline"
                  className="h-14 rounded-full border-amber-300 bg-white/80 px-8 text-base text-amber-950 hover:bg-amber-50"
                >
                  Boutique en ligne
                </Button>
              </a>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              <div className="rounded-3xl border border-white/70 bg-white/90 p-5 shadow-[0_18px_45px_rgba(120,53,15,0.08)]">
                <p className="text-3xl font-bold text-amber-900">68+</p>
                <p className="mt-2 text-sm text-stone-600">ans de savoir-faire artisanal</p>
              </div>
              <div className="rounded-3xl border border-white/70 bg-white/90 p-5 shadow-[0_18px_45px_rgba(120,53,15,0.08)]">
                <p className="text-3xl font-bold text-amber-900">100%</p>
                <p className="mt-2 text-sm text-stone-600">finitions pensées pour une image premium</p>
              </div>
              <div className="rounded-3xl border border-white/70 bg-white/90 p-5 shadow-[0_18px_45px_rgba(120,53,15,0.08)]">
                <p className="text-3xl font-bold text-amber-900">24h</p>
                <p className="mt-2 text-sm text-stone-600">pour organiser les commandes sélectionnées</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] border border-white/70 bg-[linear-gradient(160deg,#2f1705_0%,#5f3210_45%,#b06a18_100%)] p-4 text-white shadow-[0_30px_80px_rgba(68,32,8,0.35)]">
              <div className="relative overflow-hidden rounded-[1.75rem]">
                <Image
                  src="https://images.unsplash.com/photo-1519869325930-281384150729?q=80&w=2070&auto=format&fit=crop"
                  alt="Photo premium des produits Essoukri"
                  className="h-[430px] w-full object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(25,16,10,0.12)_0%,rgba(25,16,10,0.55)_100%)]" />
                <div className="absolute left-0 top-0 flex w-full items-center justify-between p-6">
                  <div>
                    <p className="text-sm uppercase tracking-[0.25em] text-amber-100/90">Edition Maison</p>
                    <h2 className="mt-2 font-headline text-3xl font-bold">Patisserie Fine</h2>
                  </div>
                  <div className="rounded-full bg-white/10 p-3 backdrop-blur-sm">
                    <Crown className="h-6 w-6 text-amber-100" />
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <div className="rounded-[1.75rem] border border-white/10 bg-white/10 p-6 backdrop-blur-md">
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <div>
                        <p className="text-sm text-amber-100/70">Selection vedette</p>
                        <p className="font-headline text-2xl">Assortiment Royal</p>
                      </div>
                      <span className="rounded-full bg-white/15 px-3 py-1 text-xs uppercase tracking-[0.2em] text-amber-100">
                        Nouveaute
                      </span>
                    </div>

                    <div className="mt-5 space-y-4">
                      <div className="rounded-2xl bg-white/10 p-4">
                        <p className="text-sm text-amber-100/75">Composition</p>
                        <p className="mt-2 text-base leading-7 text-white/90">
                          Mini entremets, tartelettes de saison, éclairs signature et douceurs de réception.
                        </p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl bg-white/10 p-4">
                          <p className="text-sm text-amber-100/75">Texture</p>
                          <p className="mt-1 font-medium">Léger, fondant, croustillant</p>
                        </div>
                        <div className="rounded-2xl bg-white/10 p-4">
                          <p className="text-sm text-amber-100/75">Presentation</p>
                          <p className="mt-1 font-medium">Finitions premium et coffret chic</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                  <Award className="h-5 w-5 text-amber-200" />
                  <p className="mt-3 text-sm font-medium">Image haut de gamme</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                  <Gift className="h-5 w-5 text-amber-200" />
                  <p className="mt-3 text-sm font-medium">Offres cadeau</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/10 p-4">
                  <ChefHat className="h-5 w-5 text-amber-200" />
                  <p className="mt-3 text-sm font-medium">Fabrication maison</p>
                </div>
              </div>
            </div>

            <div className="absolute -bottom-8 -left-4 rounded-3xl border border-amber-200 bg-white p-5 shadow-xl sm:left-auto sm:right-8">
              <p className="text-xs uppercase tracking-[0.24em] text-amber-700">Best Seller</p>
              <p className="mt-1 font-headline text-xl font-bold text-amber-950">Tartelettes Signature</p>
              <p className="mt-1 text-sm text-stone-600">Fruits frais, crème légère, finition brillante</p>
            </div>
          </div>
        </div>
      </section>

      <section id="groupe" className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-16 lg:grid-cols-2 lg:items-center">
            <div className="relative">
              <div className="aspect-[4/5] overflow-hidden rounded-[2.5rem] border border-amber-200/50 shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=2070&auto=format&fit=crop"
                  alt="Groupe Essoukri - Excellence"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="absolute -bottom-8 -right-8 hidden rounded-3xl bg-amber-900 p-8 text-white shadow-2xl lg:block">
                <p className="font-headline text-4xl font-bold">1955</p>
                <p className="text-sm uppercase tracking-widest text-amber-200">Héritage & Prestige</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-700">L'Héritage Essoukri</p>
              <h2 className="mt-6 font-headline text-4xl font-bold text-amber-950 sm:text-5xl">
                Une Vision du Luxe et de la Gastronomie.
              </h2>
              <p className="mt-8 text-lg leading-relaxed text-stone-600">
                Depuis plus de six décennies, le Groupe Essoukri incarne l'excellence de l'artisanat tunisien. Ce qui a commencé comme une quête de la pâtisserie parfaite est devenu un groupe multidisciplinaire dédié à l'art de recevoir.
              </p>
              <p className="mt-6 text-lg leading-relaxed text-stone-600">
                Notre engagement : sublimer chaque détail, des ingrédients les plus nobles à la mise en scène la plus sophistiquée, pour faire de vos événements des moments de pure magie.
              </p>

              <div className="mt-10 grid gap-6 sm:grid-cols-2">
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-amber-100 p-3 text-amber-800">
                    <Crown className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-amber-950">Qualité Sans Compromis</h4>
                    <p className="mt-1 text-sm text-stone-600">Sélection rigoureuse des meilleurs produits mondiaux.</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-2xl bg-amber-100 p-3 text-amber-800">
                    <HeartHandshake className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-amber-950">Service de Prestige</h4>
                    <p className="mt-1 text-sm text-stone-600">Un accompagnement sur mesure pour chaque client.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="bg-stone-900 px-4 py-32 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.4em] text-amber-400">Nos Services Événementiels</p>
            <h2 className="mt-6 font-headline text-4xl font-bold sm:text-6xl">L'Art de Recevoir par Essoukri.</h2>
            <div className="mx-auto mt-6 h-1 w-24 bg-amber-500" />
          </div>

          <div className="mt-24 grid gap-12 lg:grid-cols-3">
            {eventServices.map((service, index) => {
              const Icon = service.icon;
              return (
                <div key={index} className="group relative overflow-hidden rounded-[2rem] bg-stone-800/50 p-8 transition-all hover:bg-stone-800">
                  <div className="relative mb-8 h-64 overflow-hidden rounded-2xl">
                    <Image
                      src={service.image}
                      alt={service.title}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-black/20" />
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="rounded-xl bg-amber-500/20 p-3 text-amber-400">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-headline text-2xl font-bold">{service.title}</h3>
                  </div>
                  
                  <p className="mt-6 text-stone-400 leading-relaxed">
                    {service.description}
                  </p>

                  <ul className="mt-8 space-y-3">
                    {service.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-3 text-sm text-stone-300">
                        <Check className="h-4 w-4 text-amber-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-10">
                    <Button variant="outline" className="w-full rounded-full border-amber-500/30 text-amber-400 hover:bg-amber-500 hover:text-white transition-all">
                      En savoir plus
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="boutique" className="px-4 py-24 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.32em] text-amber-700">Pâtisserie de Luxe</p>
              <h2 className="mt-4 font-headline text-4xl font-bold text-amber-950 sm:text-5xl">
                La Boutique des Artisans Pâtissiers.
              </h2>
              <p className="mt-5 text-lg leading-8 text-stone-600">
                Commandez nos créations signatures en ligne. Une expérience gourmande premium livrée avec le plus grand soin.
              </p>
            </div>

            <div className="rounded-[1.75rem] border border-amber-200/70 bg-white p-5 shadow-[0_18px_45px_rgba(120,53,15,0.08)]">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-amber-100 p-3 text-amber-800">
                  <Gem className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-amber-700">Experience luxe</p>
                  <p className="font-headline text-2xl font-bold text-amber-950">Packaging premium et livraison soignée</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {bestSellers.map((product) => (
              <article
                key={product.name}
                className="group overflow-hidden rounded-[2rem] border border-amber-200/70 bg-white shadow-[0_20px_60px_rgba(120,53,15,0.08)]"
              >
                <div className="relative">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-72 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(29,16,7,0.06)_0%,rgba(29,16,7,0.34)_100%)]" />
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                      {product.badge}
                    </span>
                    <span className="rounded-full bg-white/88 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-amber-950 backdrop-blur">
                      {product.delivery}
                    </span>
                  </div>
                </div>

                <div className="p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm uppercase tracking-[0.28em] text-amber-700">{product.category}</p>
                      <h3 className="mt-3 font-headline text-3xl font-bold text-amber-950">{product.name}</h3>
                    </div>
                    <div className="rounded-2xl bg-amber-50 p-3 text-amber-800">
                      <Flame className="h-5 w-5" />
                    </div>
                  </div>

                  <p className="mt-4 leading-7 text-stone-600">{product.description}</p>

                  <div className="mt-6 flex items-end gap-3">
                    <span className="text-3xl font-bold text-amber-900">{product.price}</span>
                    <span className="pb-1 text-sm text-stone-400 line-through">{product.oldPrice}</span>
                  </div>

                  <div className="mt-8 grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product.name)}
                      className="inline-flex items-center justify-center rounded-full bg-stone-950 px-5 py-3 text-sm font-medium text-white transition hover:bg-stone-800"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Ajouter au panier
                    </button>
                    <a
                      href={purchaseHref}
                      className="inline-flex items-center justify-center rounded-full border border-amber-300 px-5 py-3 text-sm font-medium text-amber-950 transition hover:bg-amber-50"
                    >
                      Passer commande
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="collections" className="px-4 py-24 sm:px-6 lg:px-8 bg-stone-50">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.32em] text-amber-700">Nos Collections</p>
            <h2 className="mt-4 font-headline text-4xl font-bold text-amber-950 sm:text-5xl">
              Des Créations d'Exception pour vos Moments Uniques.
            </h2>
            <p className="mt-5 text-lg leading-8 text-stone-600">
              Chaque collection est une invitation au voyage, mêlant tradition et modernité pour satisfaire les palais les plus exigeants.
            </p>
          </div>

          <div className="mt-14 grid gap-6 lg:grid-cols-3">
            {signatureCollections.map((collection) => (
              <div
                key={collection.name}
                className="group rounded-[2rem] border border-amber-200/70 bg-white p-7 shadow-[0_18px_45px_rgba(120,53,15,0.08)] transition-transform duration-300 hover:-translate-y-2"
              >
                <div className="relative mb-6 h-56 overflow-hidden rounded-[1.5rem]">
                  <Image
                    src={collection.image}
                    alt={collection.name}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(29,16,7,0.06)_0%,rgba(29,16,7,0.48)_100%)]" />
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm uppercase tracking-[0.28em] text-amber-700/80">{collection.subtitle}</p>
                    <h3 className="mt-3 font-headline text-3xl font-bold text-amber-950">{collection.name}</h3>
                  </div>
                  <div className="rounded-2xl bg-amber-50 p-3 text-amber-800">
                    <CakeSlice className="h-6 w-6" />
                  </div>
                </div>

                <p className="mt-6 text-base leading-7 text-stone-600">{collection.description}</p>
                <p className="mt-6 text-2xl font-bold text-amber-900">{collection.price}</p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {collection.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-amber-800"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-8">
                  <a href={purchaseHref}>
                    <Button className="w-full rounded-full bg-stone-950 text-white hover:bg-stone-800">
                      Demander cette collection
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="savoir-faire" className="px-4 py-32 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-24 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-amber-700">L'Artisanat de Luxe</p>
              <h2 className="mt-6 font-headline text-4xl font-bold text-amber-950 sm:text-5xl">
                Un Savoir-Faire Maîtrisé.
              </h2>
              <div className="mt-12 space-y-10">
                <div className="flex gap-6">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-800">
                    <Wheat className="h-7 w-7" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-amber-950">Ingrédients Nobles</h4>
                    <p className="mt-2 text-stone-600 leading-relaxed">
                      Nous sourçons les meilleurs produits : chocolats de grands crus, vanille de Madagascar, et fruits de saison sélectionnés pour leur excellence gustative.
                    </p>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-800">
                    <ChefHat className="h-7 w-7" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-amber-950">Maîtrise Artisanale</h4>
                    <p className="mt-2 text-stone-600 leading-relaxed">
                      Nos chefs pâtissiers et traiteurs allient techniques traditionnelles et innovation pour créer des pièces uniques aux finitions couture.
                    </p>
                  </div>
                </div>
                <div className="flex gap-6">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-800">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold text-amber-950">Présentation Raffinée</h4>
                    <p className="mt-2 text-stone-600 leading-relaxed">
                      Chaque produit, chaque stand et chaque dîner est mis en scène avec une élégance rare, reflétant l'image de prestige du Groupe Essoukri.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-6 pt-12">
                <div className="aspect-square overflow-hidden rounded-3xl border border-amber-200/30 shadow-xl">
                  <Image src={productPhoto} alt="Pastry Detail" className="h-full w-full object-cover" />
                </div>
                <div className="aspect-[3/4] overflow-hidden rounded-3xl border border-amber-200/30 shadow-xl">
                  <Image src="https://images.unsplash.com/photo-1509440159596-0249088772ff?q=80&w=2070&auto=format&fit=crop" alt="Viennoiseries artisanales" className="h-full w-full object-cover" />
                </div>
              </div>
              <div className="space-y-6">
                <div className="aspect-[3/4] overflow-hidden rounded-3xl border border-amber-200/30 shadow-xl">
                  <Image src="https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=1989&auto=format&fit=crop" alt="Entremets signature" className="h-full w-full object-cover" />
                </div>
                <div className="aspect-square overflow-hidden rounded-3xl border border-amber-200/30 shadow-xl">
                  <Image src="https://images.unsplash.com/photo-1519869325930-281384150729?q=80&w=2070&auto=format&fit=crop" alt="Macarons assortis" className="h-full w-full object-cover" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-32 sm:px-6 lg:px-8 bg-stone-900 text-white text-center">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm uppercase tracking-[0.4em] text-amber-400">Prêt pour l'Exceptionnel ?</p>
          <h2 className="mt-8 font-headline text-4xl font-bold sm:text-6xl leading-tight">
            Faites de votre Prochain Événement une Signature Essoukri.
          </h2>
          <p className="mt-8 text-xl text-stone-400 leading-relaxed">
            L'achat boutique et les demandes traiteur se font directement avec notre équipe, séparément du système interne de gestion des commandes.
          </p>
          <div className="mt-12 flex flex-col gap-6 sm:flex-row sm:justify-center">
            <a href={purchaseHref}>
              <Button size="lg" className="h-16 rounded-full bg-amber-500 px-10 text-lg font-bold text-stone-950 hover:bg-amber-400">
                Passer commande
              </Button>
            </a>
            <a href="#contact">
              <Button size="lg" variant="outline" className="h-16 rounded-full border-white/30 bg-white/5 px-10 text-lg hover:bg-white/10">
                Demander un Devis Traiteur
              </Button>
            </a>
          </div>
        </div>
      </section>

      <footer id="contact" className="border-t border-amber-200/70 bg-white px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3">
              <Image
                src="/assets/logo-essoukri.jpg"
                alt="Essoukri Artisans Patissiers"
                width={54}
                height={54}
                className="rounded-2xl border border-amber-200"
              />
              <div>
                <p className="font-headline text-2xl font-bold text-amber-950">ESSOUKRI</p>
                <p className="text-sm uppercase tracking-[0.24em] text-amber-700/80">Artisans Patissiers</p>
              </div>
            </div>
            <p className="mt-5 max-w-xl leading-8 text-stone-600">
              Groupe Essoukri : Excellence et Art de Recevoir depuis 1955. Pâtisserie de luxe, traiteur d'exception et services événementiels sur mesure.
            </p>
            <div className="mt-6 flex gap-3">
              <a
                href="#"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-800 transition hover:bg-amber-100"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-800 transition hover:bg-amber-100"
              >
                <Facebook className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <p className="font-headline text-lg font-semibold text-amber-950">Navigation</p>
            <div className="mt-4 space-y-3 text-stone-600">
              <a href="#groupe" className="block transition hover:text-amber-700">
                Le Groupe
              </a>
              <a href="#services" className="block transition hover:text-amber-700">
                Nos Services
              </a>
              <a href="#boutique" className="block transition hover:text-amber-700">
                Boutique
              </a>
              <a href="#contact" className="block transition hover:text-amber-700">
                Passer commande
              </a>
            </div>
          </div>

          <div>
            <p className="font-headline text-lg font-semibold text-amber-950">Contact</p>
            <div className="mt-4 space-y-4 text-stone-600">
              <div className="flex gap-3">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-amber-700" />
                <p>Showroom Essoukri, adresse et zone de livraison a personnaliser</p>
              </div>
              <div className="flex gap-3">
                <Phone className="mt-1 h-5 w-5 shrink-0 text-amber-700" />
                <p>+216 XX XXX XXX</p>
              </div>
              <div className="flex gap-3">
                <Clock3 className="mt-1 h-5 w-5 shrink-0 text-amber-700" />
                <p>Lun - Sam : 7h30 - 19h30</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-12 flex max-w-7xl flex-col gap-3 border-t border-amber-200 pt-6 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Essoukri Artisans Patissiers. Tous droits réservés.</p>
          <div className="flex flex-wrap gap-4">
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              Image premium
            </span>
            <span className="inline-flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              Vente en ligne orientée conversion
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
