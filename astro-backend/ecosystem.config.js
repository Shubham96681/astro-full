// PM2 process config for the AstroNext FastAPI backend.
//
// First start (registers the "backend" process):
//   pm2 start ecosystem.config.js
//
// Afterwards manage it by name:
//   pm2 restart backend
//   pm2 stop backend
//   pm2 logs backend
//
// Survive reboots:
//   pm2 save && pm2 startup   (then run the command pm2 prints)
module.exports = {
  apps: [
    {
      name: "backend",
      script: "start.sh",
      interpreter: "bash",
      cwd: __dirname,
      instances: 1,
      exec_mode: "fork",
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
      env: {
        HOST: "0.0.0.0",
        PORT: "8000",
      },
    },
  ],
};
