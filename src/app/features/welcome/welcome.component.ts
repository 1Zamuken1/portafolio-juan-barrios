import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SeoService } from '../../core/services/seo.service';
import { DataService } from '../../core/services/data.service';
import { Perfil } from '../../shared/models/perfil.model';
import { Project } from '../../shared/models/project.model';

/** El icono de cada proyecto en la portada. Uno que no este aqui lleva la
 *  carpeta: no hace falta tocar esto para publicar un proyecto nuevo. */
const ICONO_PROYECTO: Record<string, string> = {
  'gastu-django': 'pi pi-chart-line',
  lectio: 'pi pi-book',
  'sgva-assistant': 'pi pi-desktop',
  seona: 'pi pi-search',
  salsamentaria: 'pi pi-shopping-cart'
};

/** Proyectos que se ven en la portada como tarjeta; el resto, en el explorador. */
const EN_PORTADA = 3;

interface Destacado {
  id: number;
  name: string;
  icono: string;
  descripcion: string;
  stack: string[];
}

@Component({
  selector: 'app-welcome',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './welcome.component.html',
  styleUrl: './welcome.component.css'
})
export class WelcomeComponent implements OnInit {
  private seo = inject(SeoService);
  private dataService = inject(DataService);

  /** Cabecera del perfil, en src/assets/data/perfil.json. */
  protected perfil = signal<Perfil | null>(null);

  /**
   * Los proyectos de la portada. Antes eran cuatro enlaces escritos a mano con
   * su id: uno nuevo no salia, y uno retirado dejaba un enlace roto.
   */
  protected destacados = signal<Destacado[]>([]);

  /** Los que no caben en la portada: siguen en el explorador. */
  protected otros = signal(0);

  lineNumbers = Array.from({ length: 70 }, (_, i) => i + 1);

  ngOnInit(): void {
    this.dataService.getStaticProjects().subscribe((proyectos: Project[]) => {
      const publicados = proyectos
        .filter((p) => p.status !== 'Draft')
        .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));
      this.destacados.set(publicados.slice(0, EN_PORTADA).map((p) => ({
        id: p.id,
        name: p.name,
        icono: ICONO_PROYECTO[p.slug ?? ''] ?? 'pi pi-folder',
        descripcion: p.shortDescription,
        stack: (p.techStack ?? []).slice(0, 4).map((t) => t.name)
      })));
      this.otros.set(Math.max(0, publicados.length - EN_PORTADA));
    });

    // Los metadatos se construyen dentro de la suscripcion para que salgan del
    // mismo sitio que la pagina. Antes el titulo, el puesto y los perfiles
    // estaban escritos aqui, y se quedaron desfasados sin que nada avisara:
    // los datos estructurados no se ven, asi que nadie los revisa.
    this.dataService.getStaticPerfil().subscribe(p => {
      this.perfil.set(p);

      this.seo.update({
        title: `Juan Esteban Barrios — ${p.titular} | ${p.especialidad}`,
        description: 'Portafolio de Juan Esteban Barrios Portela, desarrollador backend junior en Bogotá. Python y Django, TypeScript y NestJS, PostgreSQL y Docker. Proyectos: GastuApp, Lectio y SGVA Assistant.',
        path: '/',
        type: 'profile'
      });

      this.seo.setStructuredData({
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: 'Juan Esteban Barrios Portela',
        jobTitle: p.titular,
        description: `${p.formacion}. Desarrollador backend junior con Python, Django, TypeScript y NestJS.`,
        url: this.seo.absolute('/'),
        image: this.seo.absolute('/assets/images/hero/profile.jpg'),
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Bogotá',
          addressCountry: 'CO'
        },
        email: p.correo,
        knowsAbout: ['Python', 'Django', 'TypeScript', 'NestJS', 'PostgreSQL', 'Redis', 'Docker', 'Java', 'Spring Boot', 'APIs REST'],
        sameAs: [p.github, p.linkedin]
      });
    });
  }
}
