module.exports = {
  apps: [
    {
      name: 'we-mp-auto-scan',
      script: 'dist/index.js',
      cwd: __dirname,
      cron: '0 2 * * *',
      autorestart: false,
      watch: false,
      time: true,
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
