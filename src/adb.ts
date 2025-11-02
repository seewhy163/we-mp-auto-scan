import { spawn } from 'child_process';
import { delay, randomDelayMs } from './utils';

export interface AdbCommand {
  args: string[];
  label?: string;
}

const runCommand = (cmd: string, args: string[]) =>
  new Promise<void>((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${cmd} exited with code ${code}`));
      }
    });
  });

export const runAdbCommand = async (deviceId: string, command: AdbCommand) => {
  const args = deviceId ? ['-s', deviceId, ...command.args] : command.args;
  const label = command.label ? ` (${command.label})` : '';
  console.log(`Running adb${label}: adb ${args.join(' ')}`);
  await runCommand('adb', args);
};

export const runAdbSequence = async (deviceId: string, commands: AdbCommand[]) => {
  for (let index = 0; index < commands.length; index += 1) {
    const command = commands[index];
    await runAdbCommand(deviceId, command);
    if (index < commands.length - 1) {
      const waitMs = randomDelayMs();
      console.log(`Waiting ${waitMs / 1000}s before next adb command`);
      await delay(waitMs);
    }
  }
};
