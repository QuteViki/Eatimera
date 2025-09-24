// App.js
// Meal Reminder — Expo React Native (Expo)
// - Jednostavan primjer aplikacije koja reminder-a korisnika na svakih 2.5 ili 3 sata
// - Napravljeno za Expo (najlakši put da počneš)
// - Kako koristiti: u projektu pokreni `expo start`.

/*
  README (kratko)
  1) Instalacija (ako nemaš):
     - Node.js
     - npm ili yarn
     - npx create-expo-app meal-reminder
     - cd meal-reminder
     - expo install expo-notifications @react-native-async-storage/async-storage
  2) Pokretanje: `expo start` i test na uređaju ili emulatoru
  3) Za produkciju: buildaj sa EAS ili `expo build` (pogledaj Expo dokumentaciju)

  Napomene / ograničenja:
  - Zakazane lokalne notifikacije obično rade i kad je aplikacija zatvorena; međutim neke situacije (npr. reboot uređaja) mogu zahtijevati ponovno raspoređivanje notifikacija pri pokretanju uređaja.
  - Na Androidu s novijim verzijama potrebno je tražiti POST_NOTIFICATIONS dozvolu (Expo će tražiti automatski pri upitu za permision).
*/
import React, { useEffect, useState } from "react";
import { Appearance, TextInput } from "react-native";
import {
  View,
  Text,
  Button,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [intervalHours, setIntervalHours] = useState(2.5);
  const [scheduledId, setScheduledId] = useState(null);
  const [nextTrigger, setNextTrigger] = useState(null);
  const [notes, setNotes] = useState("");
  const [language, setLanguage] = useState("hr");
  const colorScheme = Appearance.getColorScheme();

  const t = {
    hr: {
      title: "Eatimera",
      interval: "Interval:",
      change: "(dodirni za promjenu)",
      start: "Započni",
      stop: "Zaustavi",
      scheduled: "Trenutno zakazano:",
      yes: "Da",
      no: "Ne",
      nextAlarm: "Sljedeći alarm:",
      notSet: "nije postavljeno",
      hint: "Napomena: ako resetiraš uređaj ili deinstaliraš aplikaciju, možda će biti potrebno ponovno podesiti notifikacije.",
      notes: "Bilješke za sebe:",
      testNotif: "Testiraj notifikaciju",
      langSwitch: "English",
    },
    en: {
      title: "Eatimera",
      interval: "Interval:",
      change: "(tap to change)",
      start: "Start",
      stop: "Stop",
      scheduled: "Scheduled:",
      yes: "Yes",
      no: "No",
      nextAlarm: "Next alarm:",
      notSet: "not set",
      hint: "Note: If you reset your device or uninstall the app, you may need to set notifications again.",
      notes: "Notes for yourself:",
      testNotif: "Test notification",
      langSwitch: "Hrvatski",
    },
  };

  const themedStyles = {
    container: {
      flex: 1,
      padding: 24,
      justifyContent: "flex-start",
      backgroundColor: colorScheme === "dark" ? "#222" : "#e8dec5ff",
    },
    title: {
      fontSize: 28,
      fontWeight: "700",
      marginBottom: 16,
      color: colorScheme === "dark" ? "#fff" : "#222",
    },
    label: {
      fontSize: 16,
      marginRight: 12,
      color: colorScheme === "dark" ? "#fff" : "#222",
    },
    intervalText: {
      fontSize: 18,
      fontWeight: "600",
      color: colorScheme === "dark" ? "#fff" : "#222",
    },
    small: {
      fontSize: 12,
      color: colorScheme === "dark" ? "#aaa" : "#31664aff",
    },
    buttons: { width: 180 },
    hint: {
      fontSize: 12,
      color: colorScheme === "dark" ? "#aaa" : "#385e32ff",
    },
    notesLabel: {
      fontSize: 16,
      marginBottom: 4,
      color: colorScheme === "dark" ? "#fff" : "#222",
    },
    notesInput: {
      borderWidth: 1,
      borderColor: colorScheme === "dark" ? "#555" : "#ccc",
      backgroundColor: colorScheme === "dark" ? "#333" : "#fff",
      color: colorScheme === "dark" ? "#fff" : "#222",
      borderRadius: 6,
      padding: 8,
      marginBottom: 12,
      minHeight: 40,
    },
    langButton: {
      alignSelf: "flex-end",
      marginBottom: 8,
      padding: 6,
      backgroundColor: colorScheme === "dark" ? "#444" : "#eee",
      borderRadius: 6,
    },
    langButtonText: {
      color: colorScheme === "dark" ? "#fff" : "#222",
      fontSize: 14,
    },
  };

  const testNotification = async () => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: t[language].title,
        body:
          language === "hr"
            ? "Ovo je testna notifikacija."
            : "This is a test notification.",
        sound: true,
      },
      trigger: null,
    });
  };

  useEffect(() => {
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          language === "hr" ? "Dozvola potrebna" : "Permission needed",
          language === "hr"
            ? "Daj dozvolu za notifikacije kako bi aplikacija mogla zvati alarm."
            : "Please allow notifications so the app can alert you."
        );
      }
      const savedId = await AsyncStorage.getItem("@scheduled_notification_id");
      const savedInterval = await AsyncStorage.getItem("@interval_hours");
      const savedNext = await AsyncStorage.getItem("@next_trigger");
      if (savedInterval) setIntervalHours(parseFloat(savedInterval));
      if (savedId) setScheduledId(savedId);
      if (savedNext) setNextTrigger(new Date(savedNext));
    })();
  }, [language]);

  const hoursToSeconds = (h) => Math.round(h * 3600);

  const scheduleReminder = async (hours) => {
    if (scheduledId) {
      try {
        await Notifications.cancelScheduledNotificationAsync(scheduledId);
      } catch (e) {}
    }
    const seconds = hoursToSeconds(hours);
    const trigger = { seconds, repeats: true };
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: language === "hr" ? "Vrijeme za jesti" : "Time to eat",
        body:
          language === "hr"
            ? `Podsjetnik: jedeš svakih ${hours} sati. Klikni za više.`
            : `Reminder: eat every ${hours} hours. Tap for more info.`,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger,
    });
    const next = new Date(Date.now() + seconds * 1000);
    await AsyncStorage.setItem("@scheduled_notification_id", id);
    await AsyncStorage.setItem("@interval_hours", String(hours));
    await AsyncStorage.setItem("@next_trigger", next.toISOString());
    setScheduledId(id);
    setNextTrigger(next);
    Alert.alert(
      language === "hr" ? "Zakazano" : "Scheduled",
      language === "hr"
        ? `Podsjetnik će se oglasiti prvi put oko ${next.toLocaleString()}`
        : `Reminder will go off first at about ${next.toLocaleString()}`
    );
  };

  const cancelReminder = async () => {
    if (!scheduledId)
      return Alert.alert(
        language === "hr"
          ? "Nema zakazane notifikacije"
          : "No scheduled notification"
      );
    try {
      await Notifications.cancelScheduledNotificationAsync(scheduledId);
      await AsyncStorage.removeItem("@scheduled_notification_id");
      await AsyncStorage.removeItem("@next_trigger");
      setScheduledId(null);
      setNextTrigger(null);
      Alert.alert(
        language === "hr" ? "Otkaženo" : "Cancelled",
        language === "hr" ? "Podsjetnik je otkazan." : "Reminder cancelled."
      );
    } catch (e) {
      Alert.alert(
        language === "hr" ? "Greška" : "Error",
        language === "hr"
          ? "Nešto je pošlo po zlu pri otkazivanju."
          : "Something went wrong while cancelling."
      );
    }
  };

  const onStartPress = async () => {
    await scheduleReminder(intervalHours);
  };

  const onToggleInterval = async () => {
    const next = intervalHours === 2.5 ? 3 : 2.5;
    setIntervalHours(next);
    await AsyncStorage.setItem("@interval_hours", String(next));
    if (scheduledId) {
      await scheduleReminder(next);
    }
  };

  return (
    <View style={themedStyles.container}>
      <TouchableOpacity
        style={themedStyles.langButton}
        onPress={() => setLanguage(language === "hr" ? "en" : "hr")}
      >
        <Text style={themedStyles.langButtonText}>
          {t[language].langSwitch}
        </Text>
      </TouchableOpacity>

      <Text style={themedStyles.title}>{t[language].title}</Text>

      <View style={{ marginBottom: 12 }}>
        <Text style={themedStyles.notesLabel}>{t[language].notes}</Text>
        <TextInput
          style={themedStyles.notesInput}
          value={notes}
          onChangeText={setNotes}
          placeholder={
            language === "hr" ? "Upiši bilješke..." : "Enter notes..."
          }
          placeholderTextColor={colorScheme === "dark" ? "#888" : "#999"}
          multiline
        />
      </View>

      <View style={styles.row}>
        <Text style={themedStyles.label}>{t[language].interval}</Text>
        <TouchableOpacity
          onPress={onToggleInterval}
          style={styles.intervalButton}
        >
          <Text style={themedStyles.intervalText}>
            {intervalHours} {language === "hr" ? "sati" : "hours"}
          </Text>
          <Text style={themedStyles.small}> {t[language].change}</Text>
        </TouchableOpacity>
      </View>

      <View style={themedStyles.buttons}>
        <Button title={t[language].start} onPress={onStartPress} />
        <View style={{ height: 12 }} />
        <Button
          title={t[language].stop}
          color="#b84461ff"
          onPress={cancelReminder}
        />
        <View style={{ height: 12 }} />
        <Button title={t[language].testNotif} onPress={testNotification} />
      </View>

      <View style={{ marginTop: 24 }}>
        <Text style={themedStyles.label}>
          {t[language].scheduled}{" "}
          {scheduledId ? t[language].yes : t[language].no}
        </Text>
        <Text style={themedStyles.label}>
          {t[language].nextAlarm}{" "}
          {nextTrigger ? nextTrigger.toLocaleString() : t[language].notSet}
        </Text>
      </View>

      <View style={{ marginTop: 24 }}>
        <Text style={themedStyles.hint}>{t[language].hint}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  intervalButton: { padding: 8 },
});
