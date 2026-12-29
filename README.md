# Pitcharge

A battery log for robotics team pit crews. It tracks every robot battery through a competition day: on the robot, resting, charging, resting again, ready. It shows which battery to put in next, warns about weak or old batteries, and keeps a log of every match.

Built for FIRST Robotics Competition and FIRST Tech Challenge style pits. Pitcharge is not made or endorsed by FIRST.

## What it does

- **Use next:** picks the best ready battery. No warnings first, then the highest voltage, then the one used in fewest matches today, then the one that has been ready longest.
- **Timers:** after a match a battery rests before charging, charges, then rests again before it is ready. Each step counts down on screen. The times are in Settings.
- **Tester readings:** save volts, internal resistance and charge percent from a battery tester. A reading in ohms (like 0.014) is turned into milliohms (14) for you.
- **Warnings:** low voltage on a ready battery, high internal resistance, old batteries, and a battery left on the charger too long.
- **Match log:** every match with the battery used and how many volts it used. Share the log, or every tester reading, as a spreadsheet file.
- **Private:** everything stays on the phone. No account, no internet, nothing sent anywhere.

## How the code is laid out

| Path | What is in it |
| --- | --- |
| `src/logic/` | The rules, with no phone code: data types, every change (`state.ts`), what to show and what to pick (`insights.ts`), spreadsheet export (`csv.ts`) and sample batteries. |
| `src/ui/` | The screens: the pit page, the battery page, the match log, settings, and the form sheet every form uses. |
| `src/storage.ts` | Saving on the phone with AsyncStorage. |
| `tests/` | Tests for the rules, run with Node's own test runner. |
| `__tests__/` | Tests that render the real app and tap through it. |

Every change goes through one function, `reduce(state, action, now)`, so the rules can be tested without a phone.

## Run the tests

```
npm install
npm test
npm run typecheck
```

## Try it on your iPhone from a Windows computer

1. Install Node.js (the long term support version) from nodejs.org.
2. Install **Expo Go** from the App Store on your iPhone.
3. Copy this folder to your computer, open a terminal in it, and run `npm install`.
4. Run `npx expo start`. A square code appears in the terminal.
5. Open your iPhone's Camera, point it at the code, and tap the banner. The app opens in Expo Go.
6. Your iPhone and computer need to be on the same Wi-Fi. If it will not connect (school Wi-Fi often blocks it), stop with Control and C, and run `npx expo start --tunnel` instead. If it asks to install a helper for this, say yes.
7. Tap **Try it with sample batteries** to see a busy competition pit, or **Add your first battery** to start from nothing.

When you save a file on your computer, the app on your phone reloads by itself.

### What to try

- Put a battery on the robot, then take it off with a voltage after the match. It should start resting, then say it can go on the charger.
- Open a battery and add a tester reading of 0.024 for internal resistance. It should save as 24 milliohms and show a warning.
- Put a second battery on the robot while one is already on. The first one should come off by itself.
- Close Expo Go completely and open the app again. Everything should still be there.
- Share the match log from the Match log tab and open it in a spreadsheet app.

## Put it on the App Store

These steps cost money and create accounts in your name, so they are yours to do.

1. **Join the Apple Developer Program.** It costs 99 US dollars a year, charged in Canadian dollars. You need an Apple Account with two-factor authentication, you must be the age of majority where you live, and your legal name is shown as the seller. Sign up at developer.apple.com/programs.
2. **Make a free Expo account** at expo.dev. The free plan includes a small number of cloud builds each month, which is enough for this app.
3. **Choose the app's permanent identifier.** `app.json` uses `com.jenishapatel.pitcharge`. Change it now if you want something else, because it cannot change after the app is on the App Store.
4. **Build in the cloud from Windows.** In this folder run `npx eas-cli@latest login`, then `npx eas-cli@latest build --platform ios --profile production`. It asks to sign in to your Apple account and makes the signing certificates for you. No Mac needed.
5. **Send the build to Apple.** Run `npx eas-cli@latest submit --platform ios --latest`. The build shows up in App Store Connect once Apple has processed it.
6. **Test it with TestFlight** (the TestFlight app on your iPhone) before going public. You can invite teammates to test too.
7. **Fill in the App Store page** in App Store Connect:
   - Name, subtitle and description. Say it is for robotics teams. Do not put "FIRST" in the app name, because it is FIRST's trademark.
   - Screenshots from your iPhone of the pit page, a battery page and the match log, at the size App Store Connect asks for.
   - Privacy: choose "Data Not Collected", because nothing leaves the phone.
   - A privacy policy web address and a support web address. A page on your portfolio site works for both.
   - Age rating questions (all "no" for this app), price (free), and category (Productivity or Utilities).
8. **Submit for review.** Apple tells you the result in App Store Connect. If they ask for changes, fix them, build again, and submit again.

## Ideas for the next version

- Share the pit between phones on the same team.
- A home screen widget showing the next battery.
- Charger slots, so the app knows which charger each battery is on.
- Reading a battery's QR sticker with the camera.
