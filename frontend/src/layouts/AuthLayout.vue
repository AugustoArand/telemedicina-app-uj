<script setup lang="ts">
import { CalendarCheck, FileSignature, ShieldCheck, Stethoscope, Video } from 'lucide-vue-next';
</script>

<template>
  <div class="auth">
    <section class="aside">
      <div class="brand"><div class="logo"><Stethoscope :size="18" /></div><strong>HealthTech</strong></div>
      <div class="pitch">
        <h1>Cuidado em saúde, de onde você estiver.</h1>
        <p>Teleconsultas, prontuário eletrônico e receitas digitais com assinatura certificada — em uma só plataforma.</p>
        <ul>
          <li><Video :size="18" /> Teleconsultas em vídeo com seu médico</li>
          <li><CalendarCheck :size="18" /> Agendamento por convênio ou particular</li>
          <li><FileSignature :size="18" /> Receitas e atestados com assinatura digital</li>
          <li><ShieldCheck :size="18" /> Dados protegidos conforme a LGPD</li>
        </ul>
      </div>
      <p class="foot">© {{ new Date().getFullYear() }} HealthTech</p>
    </section>
    <main class="form-side">
      <div class="form-box"><slot /></div>
    </main>
  </div>
</template>

<style scoped>
.auth { min-height: 100vh; display: grid; grid-template-columns: minmax(380px, 5fr) 7fr; }
.aside {
  display: flex; flex-direction: column; justify-content: space-between; padding: 40px;
  background: linear-gradient(160deg, var(--blue-700), var(--blue-900)); color: #fff; position: relative; overflow: hidden;
}
.aside::after {
  content: ''; position: absolute; width: 480px; height: 480px; right: -180px; bottom: -160px; border-radius: 50%;
  background: radial-gradient(circle, rgba(255,255,255,0.12), transparent 70%);
}
.brand { display: flex; align-items: center; gap: 10px; font-size: 16px; }
.logo { width: 34px; height: 34px; border-radius: 10px; display: grid; place-items: center; background: rgba(255,255,255,0.15); }
.pitch h1 { font-size: 30px; line-height: 1.2; max-width: 380px; }
.pitch p { margin-top: 12px; color: rgba(255,255,255,0.75); max-width: 400px; }
.pitch ul { list-style: none; padding: 0; margin: 28px 0 0; display: flex; flex-direction: column; gap: 14px; }
.pitch li { display: flex; align-items: center; gap: 12px; color: rgba(255,255,255,0.9); }
.pitch li svg { padding: 6px; width: 30px; height: 30px; border-radius: 8px; background: rgba(255,255,255,0.12); }
.foot { font-size: 12px; color: rgba(255,255,255,0.5); }
.form-side { display: flex; align-items: center; justify-content: center; padding: 40px 24px; background: var(--surface); }
.form-box { width: 100%; max-width: 440px; }
@media (max-width: 900px) { .auth { grid-template-columns: 1fr; } .aside { display: none; } }
</style>
