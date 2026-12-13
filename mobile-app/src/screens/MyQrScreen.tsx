import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Share,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "../constants/colors";
import { useAuth } from "../context/AuthContext";

export default function MyQrScreen({ navigation }: any) {
  const { user } = useAuth();

  const username = user?.username || "korisnik";
  const email = user?.email || "";
  const qrPayload = JSON.stringify({
    app: "PayGo",
    username,
    email,
  });

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Moj PayGo korisnički kod: @${username}`,
      });
    } catch {
      Alert.alert("Greška", "Nije moguće podijeliti kod.");
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.75}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate("MyQr")}>
          <Text>Moj QR kod</Text>
        </TouchableOpacity>

        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.content}>
        <Text style={styles.subtitle}>
          Pokaži ovaj QR kod drugim članovima da te lakše dodaju u grupu.
        </Text>

        <View style={styles.qrCard}>
          <QRCode
            value={qrPayload}
            size={210}
            backgroundColor={COLORS.surface}
            color={COLORS.textPrimary}
          />
          <Text style={styles.usernameText}>@{username}</Text>
          {email ? <Text style={styles.emailText}>{email}</Text> : null}
        </View>

        <TouchableOpacity
          style={styles.shareBtn}
          onPress={handleShare}
          activeOpacity={0.85}
        >
          <Ionicons name="share-outline" size={18} color={COLORS.textWhite} />
          <Text style={styles.shareBtnText}>Podijeli korisničko ime</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  headerSpacer: {
    width: 34,
  },
  content: {
    flex: 1,
    padding: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  qrCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    width: "100%",
    maxWidth: 320,
  },
  usernameText: {
    marginTop: 18,
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  emailText: {
    marginTop: 4,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  shareBtn: {
    marginTop: 22,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  shareBtnText: {
    color: COLORS.textWhite,
    fontSize: 15,
    fontWeight: "bold",
  },
});
