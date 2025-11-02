import config from './config';
import { runAdbSequence, runAdbCommand } from './adb';
import { login, fetchQrCodeMetadata, pollQrCodeImage } from './api';
import { delay, randomDelayMs } from './utils';

const PRE_PUBLIC_ACCOUNT_WAIT_MS = 15_000;
const POST_PUBLIC_ACCOUNT_WAIT_MS = 5_000;
const CLOSE_WAIT_MS = 20_000;

const prepareScanDevice = async () => {
  console.log('Preparing scan device for WeChat QR workflow...');
  await runAdbSequence(config.scanDeviceId, [
    { args: ['shell', 'input', 'keyevent', '224'], label: 'wake screen' },
    { args: ['shell', 'input', 'swipe', '300', '1000', '300', '500'], label: 'unlock' },
    { args: ['shell', 'am', 'force-stop', 'com.tencent.mm'], label: 'pre-close WeChat' },
    {
      args: ['shell', 'am', 'start', '-n', 'com.tencent.mm/.ui.LauncherUI'],
      label: 'launch WeChat',
    },
    {
      args: ['shell', 'input', 'tap', `${config.plusButton.x}`, `${config.plusButton.y}`],
      label: 'tap add button',
    },
  ]);
};

const showQrOnDisplayDevice = async (imageUrl: string) => {
  console.log('Displaying QR code on presentation device...');
  await runAdbSequence(config.displayDeviceId, [
    { args: ['shell', 'input', 'keyevent', '224'], label: 'wake screen' },
    { args: ['shell', 'input', 'swipe', '300', '1000', '300', '500'], label: 'unlock' },
    {
      args: [
        'shell',
        'am',
        'start',
        '-a',
        'android.intent.action.VIEW',
        '-d',
        imageUrl,
      ],
      label: 'open QR code URL',
    },
  ]);
};

const triggerScanFlow = async () => {
  console.log('Triggering scan action on scan device...');
  await runAdbCommand(config.scanDeviceId, {
    args: ['shell', 'input', 'tap', `${config.scanButton.x}`, `${config.scanButton.y}`],
    label: 'open scan page',
  });

  const postScanDelay = randomDelayMs();
  console.log(`Waiting ${postScanDelay / 1000}s before next action`);
  await delay(postScanDelay);

  console.log(
    `Waiting additional ${PRE_PUBLIC_ACCOUNT_WAIT_MS / 1000}s before public account selection or confirm step`,
  );
  await delay(PRE_PUBLIC_ACCOUNT_WAIT_MS);

  if (config.enablePublicAccountSelection) {
    await runAdbCommand(config.scanDeviceId, {
      args: [
        'shell',
        'input',
        'tap',
        `${config.publicAccountButton.x}`,
        `${config.publicAccountButton.y}`,
      ],
      label: 'select public account',
    });

    const postSelectionDelay = randomDelayMs();
    console.log(`Waiting ${postSelectionDelay / 1000}s before confirm countdown`);
    await delay(postSelectionDelay);

    console.log(
      `Waiting additional ${POST_PUBLIC_ACCOUNT_WAIT_MS / 1000}s after public account selection before confirm`,
    );
    await delay(POST_PUBLIC_ACCOUNT_WAIT_MS);
  } else {
    console.log('Public account selection disabled by configuration; proceeding directly to confirm.');
  }

  await runAdbCommand(config.scanDeviceId, {
    args: ['shell', 'input', 'tap', `${config.confirmButton.x}`, `${config.confirmButton.y}`],
    label: 'confirm scan',
  });

  const preCloseDelay = randomDelayMs();
  console.log(`Waiting ${preCloseDelay / 1000}s before close countdown`);
  await delay(preCloseDelay);

  console.log(`Waiting additional ${CLOSE_WAIT_MS / 1000}s before closing WeChat`);
  await delay(CLOSE_WAIT_MS);

  await runAdbCommand(config.scanDeviceId, {
    args: ['shell', 'am', 'force-stop', 'com.tencent.mm'],
    label: 'close WeChat',
  });
};

const main = async () => {
  try {
    await prepareScanDevice();
    await delay(randomDelayMs());

    console.log('Authenticating with WERSS API...');
    const { accessToken, expiresIn } = await login(
      config.apiBaseUrl,
      config.username,
      config.password,
    );
    console.log(`Received access token valid for ${expiresIn} seconds.`);

    console.log('Requesting QR code metadata...');
    const qrMetadata = await fetchQrCodeMetadata(config.apiBaseUrl, accessToken);
    console.log(`QR code path: ${qrMetadata.codePath}`);

    console.log('Polling for QR code image availability...');
    await pollQrCodeImage(
      qrMetadata.imageUrl,
      config.qrPollMaxAttempts,
      config.qrPollIntervalMs,
    );
    console.log(`QR code is ready at ${qrMetadata.imageUrl}`);

    await delay(randomDelayMs());
    await showQrOnDisplayDevice(qrMetadata.imageUrl);
    await delay(randomDelayMs());
    await triggerScanFlow();

    console.log('Workflow complete.');
  } catch (error) {
    console.error('Automation failed:', error);
    process.exitCode = 1;
  }
};

main();
