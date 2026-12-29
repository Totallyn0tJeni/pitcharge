/// <reference types="jest" />
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import App from '../App';

async function seen(text: string | RegExp, options?: { exact?: boolean }) {
  expect((await screen.findAllByText(text, options)).length).toBeGreaterThan(0);
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

test('a new team sees the welcome card and can load sample batteries', async () => {
  await render(<App />);
  await seen('Know which battery goes in next');
  await fireEvent.press(screen.getByText('Try it with sample batteries'));
  await seen('On the robot', { exact: true });
  await seen('Use next');
  expect(screen.getAllByText('2026 A').length).toBeGreaterThan(0);
  // Saved on the phone.
  await waitFor(async () => expect(await AsyncStorage.getItem('pitcharge-state-v1')).toContain('2026 A'));
});

test('add a battery, put it on the robot, take it off, and see it in the match log', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByText('Add your first battery'));
  await fireEvent.changeText(screen.getByLabelText('Name'), '7');
  await fireEvent.press(screen.getByText('Add battery'));
  await seen('Put 7 on the robot');

  await fireEvent.press(screen.getByText('Put 7 on the robot'));
  await fireEvent.changeText(screen.getByLabelText('Match'), 'Qualification 12');
  await fireEvent.changeText(screen.getByLabelText('Volts before the match (optional)'), '13.05');
  await fireEvent.press(screen.getByText('Put it on the robot'));
  await seen(/On the robot for Qualification 12/);

  await fireEvent.press(screen.getAllByText('Take it off the robot')[0]);
  await fireEvent.changeText(screen.getByLabelText('Volts after the match (optional)'), '12,25');
  await fireEvent.press(screen.getByText('Take it off'));
  await seen(/Resting after the match/);

  await fireEvent.press(screen.getByText('Match log'));
  await seen(/13\.05 to 12\.25 volts/);
  await seen(/uses 0\.80 volts on average/);
});

test('the battery page moves a battery through the charger', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByText('Add your first battery'));
  await fireEvent.changeText(screen.getByLabelText('Name'), 'B');
  await fireEvent.press(screen.getByText('Add battery'));
  await fireEvent.press(await screen.findByLabelText(/^B, Ready/));
  await seen('Tester readings');
  await fireEvent.press(screen.getByText('Top it up on the charger'));
  await seen('Take it off the charger');
  await fireEvent.press(screen.getByText('Take it off the charger'));
  await seen(/Resting after charging/);

  await fireEvent.press(screen.getByText('Add a tester reading'));
  await fireEvent.changeText(screen.getByLabelText('Volts'), '12.95');
  await fireEvent.changeText(screen.getByLabelText('Internal resistance (milliohms)'), '0.024');
  await fireEvent.press(screen.getByText('Save reading'));
  await seen(/12\.95 volts.*24 milliohms/);
  await seen(/over your 20 milliohm limit/);
  await act(async () => {});
});

test('settings change the charge timer and the team name', async () => {
  await render(<App />);
  await fireEvent.press(await screen.findByText('Try it with sample batteries'));
  await fireEvent.press(screen.getByText('Settings'));
  await fireEvent.press(screen.getByLabelText(/^Full charge takes, 75 minutes/));
  await fireEvent.changeText(screen.getByLabelText('minutes'), '90');
  await fireEvent.press(screen.getByText('Save'));
  await seen('90 minutes');

  await fireEvent.press(screen.getByText('Change team name'));
  await fireEvent.changeText(screen.getByLabelText('Team name or number'), 'Team 3560');
  await fireEvent.press(screen.getByText('Save'));
  await fireEvent.press(screen.getByText('Pit'));
  await seen('Team 3560');
});

test('a bad voltage is refused and nothing changes', async () => {
  const { Alert } = require('react-native');
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await render(<App />);
  await fireEvent.press(await screen.findByText('Add your first battery'));
  await fireEvent.changeText(screen.getByLabelText('Name'), '1');
  await fireEvent.press(screen.getByText('Add battery'));
  await fireEvent.press(await screen.findByText('Put 1 on the robot'));
  await fireEvent.changeText(screen.getByLabelText('Volts before the match (optional)'), '130');
  await fireEvent.press(screen.getByText('Put it on the robot'));
  expect(alert).toHaveBeenCalledWith('That did not work', expect.stringContaining('voltage does not look right'));
  expect(screen.queryByText(/On the robot for/)).toBeNull();
  alert.mockRestore();
});
