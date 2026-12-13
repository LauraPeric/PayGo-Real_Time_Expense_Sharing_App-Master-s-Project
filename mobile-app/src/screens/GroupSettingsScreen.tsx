import { useEffect, useMemo, useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useTrips } from "../context/TripsContext";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../constants/colors";
import {
  attachNicknameSuffix,
  EXAMPLE_FULL_USERNAME,
  hasNicknameSuffix,
  normalizeUsernameInput,
} from "../utils/username";

interface ChatMediaItem {
  id: string;
  uri: string;
  sender?: string;
}

function getBaseNickname(handle: string): string {
  const clean = normalizeUsernameInput(handle);
  const idx = clean.indexOf("_");
  return idx > 0 ? clean.slice(0, idx) : clean;
}

function extractChatMedia(trip: any): ChatMediaItem[] {
  const items: ChatMediaItem[] = [];

  if (Array.isArray(trip?.media)) {
    trip.media.forEach((m: any, idx: number) => {
      const uri = typeof m === "string" ? m : m?.uri || m?.url;
      if (uri) {
        items.push({
          id: m?.id || `media_${idx}`,
          uri,
          sender: m?.sender || m?.uploadedBy,
        });
      }
    });
  }

  if (Array.isArray(trip?.messages)) {
    trip.messages.forEach((msg: any, idx: number) => {
      const uri =
        msg?.imageUri ||
        msg?.imageUrl ||
        msg?.photoUri ||
        msg?.photoUrl ||
        (msg?.type === "image" ? msg?.uri || msg?.url : null);
      if (uri) {
        items.push({
          id: msg?.id || `msg_img_${idx}`,
          uri,
          sender: msg?.sender || msg?.username || msg?.author,
        });
      }
    });
  }

  return items;
}

export default function GroupSettingsScreen({ route, navigation }: any) {
  const { tripId } = route.params;
  const { trips, addMemberToTrip } = useTrips();
  const auth = useAuth() as any;
  const user = auth?.user;

  const [newMember, setNewMember] = useState("");
  const [qrModalVisible, setQrModalVisible] = useState(false);
  const [mediaModalVisible, setMediaModalVisible] = useState(false);
  const [activePhoto, setActivePhoto] = useState<ChatMediaItem | null>(null);
  const [profileFullUsername, setProfileFullUsername] = useState<string>(
    normalizeUsernameInput(user?.username || ""),
  );

  const trip = trips.find((t) => t.id === tripId);

  useEffect(() => {
    let active = true;

    const syncProfileHandle = async () => {
      const raw = normalizeUsernameInput(user?.username || "");
      if (!raw) return;

      if (hasNicknameSuffix(raw)) {
        if (active) setProfileFullUsername(raw);
        return;
      }

      const full = normalizeUsernameInput(await attachNicknameSuffix(raw));
      if (active && full) {
        setProfileFullUsername(full);
      }
    };

    syncProfileHandle();
    return () => {
      active = false;
    };
  }, [user?.username]);

  if (!trip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Grupa nije pronađena.</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>Natrag</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const codeSuffix = String(trip.id).slice(-6);
  const chatPhotos = useMemo(() => extractChatMedia(trip), [trip]);
  const lastTwoPhotos = chatPhotos.slice(-2);

  const normalizedMembers = useMemo(() => {
    const unique = new Set<string>();
    (trip.members || []).forEach((m: string) => {
      const handle = normalizeUsernameInput(m);
      if (handle) unique.add(handle);
    });
    return Array.from(unique);
  }, [trip.members]);

  const currentUserBase = getBaseNickname(profileFullUsername);

  const resolveDisplayMember = (memberHandle: string) => {
    const clean = normalizeUsernameInput(memberHandle);
    if (!clean) return clean;

    if (profileFullUsername) {
      if (clean === profileFullUsername) return profileFullUsername;
      if (
        currentUserBase &&
        (clean === currentUserBase ||
          getBaseNickname(clean) === currentUserBase)
      ) {
        return profileFullUsername;
      }
    }

    return clean;
  };

  const memberBalances = useMemo(() => {
    const map: Record<string, { paid: number; share: number; net: number }> =
      {};

    normalizedMembers.forEach((member) => {
      map[member] = { paid: 0, share: 0, net: 0 };
    });

    const expenses = trip.expenses || [];
    expenses.forEach((exp: any) => {
      const amount = Number(exp.amount) || 0;
      const payer =
        normalizeUsernameInput(exp.paidBy || "") || normalizedMembers[0];
      if (payer) {
        if (!map[payer]) map[payer] = { paid: 0, share: 0, net: 0 };
        map[payer].paid += amount;
      }

      if (Array.isArray(exp.items) && exp.items.length > 0) {
        exp.items.forEach((item: any) => {
          const itemPrice = Number(item.price) || 0;
          const consumers: string[] = Array.isArray(item.selectedBy)
            ? item.selectedBy.map(normalizeUsernameInput).filter(Boolean)
            : [];
          const targets = consumers.length > 0 ? consumers : normalizedMembers;
          if (targets.length > 0) {
            const perConsumer = itemPrice / targets.length;
            targets.forEach((person) => {
              if (!map[person]) map[person] = { paid: 0, share: 0, net: 0 };
              map[person].share += perConsumer;
            });
          }
        });
      } else {
        const participants: string[] =
          Array.isArray(exp.participants) && exp.participants.length > 0
            ? exp.participants.map(normalizeUsernameInput).filter(Boolean)
            : normalizedMembers;
        if (participants.length > 0) {
          const perPerson = amount / participants.length;
          participants.forEach((person) => {
            if (!map[person]) map[person] = { paid: 0, share: 0, net: 0 };
            map[person].share += perPerson;
          });
        }
      }
    });

    Object.keys(map).forEach((member) => {
      map[member].net = map[member].paid - map[member].share;
    });

    return map;
  }, [normalizedMembers, trip.expenses]);

  const totalExpenses = useMemo(
    () =>
      (trip.expenses || []).reduce(
        (sum: number, e: any) => sum + (Number(e.amount) || 0),
        0,
      ),
    [trip.expenses],
  );

  const handleAddMember = () => {
    const clean = normalizeUsernameInput(newMember);
    if (!clean) {
      Alert.alert("Greška", "Unesi korisničko ime člana.");
      return;
    }
    const ok = addMemberToTrip(trip.id, clean);
    if (!ok) {
      Alert.alert("Info", "Korisnik je već u grupi.");
      return;
    }
    setNewMember("");
  };

  const handleScanQrPlaceholder = () => {
    const fallbackHandle = profileFullUsername || "clan";
    const ok = addMemberToTrip(trip.id, fallbackHandle);
    if (!ok) {
      Alert.alert("Info", `${fallbackHandle} je već u grupi.`);
      return;
    }
    setQrModalVisible(false);
    Alert.alert("Dodano", `${fallbackHandle} je dodan u grupu.`);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.75}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.textChat} />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          Postavke grupe
        </Text>

        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.groupName}>{trip.name}</Text>
        {trip.description ? (
          <Text style={styles.groupDesc}>{trip.description}</Text>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Stanje po članu</Text>
          <Text style={styles.summaryLine}>
            Ukupno troškova:{" "}
            <Text style={styles.bold}>
              {totalExpenses.toFixed(2)} {trip.currency}
            </Text>
          </Text>

          {normalizedMembers.map((member) => {
            const stat = memberBalances[member] || {
              paid: 0,
              share: 0,
              net: 0,
            };
            const isOwed = stat.net > 0.009;
            const isOwing = stat.net < -0.009;

            const statusBadge = isOwed
              ? `Potražuje +${stat.net.toFixed(2)} ${trip.currency}`
              : isOwing
                ? `Duguje ${Math.abs(stat.net).toFixed(2)} ${trip.currency}`
                : "Podmireno";

            return (
              <View key={member} style={styles.memberCardRow}>
                <View style={styles.memberTopLine}>
                  <Text style={styles.memberName}>
                    {resolveDisplayMember(member)}
                  </Text>
                  <Text
                    style={[
                      styles.memberBadge,
                      isOwed && styles.positiveText,
                      isOwing && styles.negativeText,
                    ]}
                  >
                    {statusBadge}
                  </Text>
                </View>

                <View style={styles.memberMetricsLine}>
                  <Text style={styles.metricText}>
                    Platio/la:{" "}
                    <Text style={styles.metricValue}>
                      {stat.paid.toFixed(2)} {trip.currency}
                    </Text>
                  </Text>
                  <Text style={styles.metricText}>
                    Udio:{" "}
                    <Text style={styles.metricValue}>
                      {stat.share.toFixed(2)} {trip.currency}
                    </Text>
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dodaj člana</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder={`npr. ${EXAMPLE_FULL_USERNAME}`}
              placeholderTextColor={COLORS.textHint}
              autoCapitalize="none"
              autoCorrect={false}
              value={newMember}
              onChangeText={setNewMember}
            />
            <TouchableOpacity style={styles.smallBtn} onPress={handleAddMember}>
              <Text style={styles.smallBtnText}>Dodaj</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.qrActionRow}
            activeOpacity={0.8}
            onPress={() => setQrModalVisible(true)}
          >
            <View style={styles.qrActionLeft}>
              <Ionicons
                name="qr-code-outline"
                size={20}
                color={COLORS.primary}
              />
              <Text style={styles.qrActionText}>QR kod grupe i skeniranje</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.mediaFolderCard}
          activeOpacity={0.8}
          onPress={() => setMediaModalVisible(true)}
        >
          <View style={styles.folderLeft}>
            <View style={styles.folderIconBox}>
              <Ionicons name="folder-open" size={22} color={COLORS.primary} />
            </View>
            <View>
              <Text style={styles.cardTitleNoMargin}>Medijski sadržaj</Text>
              <Text style={styles.folderSubtitle}>
                {chatPhotos.length}{" "}
                {chatPhotos.length === 1 ? "slika iz chata" : "slika iz chata"}
              </Text>
            </View>
          </View>

          <View style={styles.folderRight}>
            <View style={styles.twoPreviewRow}>
              {[0, 1].map((slotIndex) => {
                const photo = lastTwoPhotos[slotIndex];
                return photo ? (
                  <Image
                    key={photo.id}
                    source={{ uri: photo.uri }}
                    style={styles.previewThumb}
                    resizeMode="cover"
                  />
                ) : (
                  <View key={slotIndex} style={styles.previewPlaceholder}>
                    <Ionicons
                      name="image-outline"
                      size={16}
                      color={COLORS.textHint}
                    />
                  </View>
                );
              })}
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.textSecondary}
            />
          </View>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={qrModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setQrModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>QR kod grupe</Text>
              <TouchableOpacity onPress={() => setQrModalVisible(false)}>
                <Text style={styles.linkText}>Zatvori</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.qrBlock}>
              <Text style={styles.mutedHint}>
                Drugi korisnici skeniraju ovaj kod da uđu u grupu.
              </Text>
              <View style={styles.qrBox}>
                <Text style={styles.qrTitle}>{trip.name}</Text>
                <Text style={styles.qrCode}>#{codeSuffix}</Text>
              </View>
            </View>

            <View style={styles.scanBlock}>
              <View style={styles.flex}>
                <Text style={styles.cardTitleNoMargin}>
                  Skeniraj tuđi QR kod
                </Text>
                <Text style={styles.mutedHintLeft}>
                  Dodaj člana čiji kod očitaš.
                </Text>
              </View>
              <TouchableOpacity
                style={styles.scanBtn}
                activeOpacity={0.85}
                onPress={handleScanQrPlaceholder}
              >
                <Text style={styles.scanBtnText}>Skeniraj</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={mediaModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setActivePhoto(null);
          setMediaModalVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Medijski sadržaj</Text>
              <TouchableOpacity
                onPress={() => {
                  setActivePhoto(null);
                  setMediaModalVisible(false);
                }}
              >
                <Text style={styles.linkText}>Zatvori</Text>
              </TouchableOpacity>
            </View>

            {activePhoto ? (
              <View style={styles.singlePhotoBox}>
                <Image
                  source={{ uri: activePhoto.uri }}
                  style={styles.fullPhoto}
                  resizeMode="contain"
                />
                {activePhoto.sender ? (
                  <Text style={styles.photoSender}>
                    Poslao/la: {resolveDisplayMember(activePhoto.sender)}
                  </Text>
                ) : null}
                <TouchableOpacity
                  style={styles.backToGridBtn}
                  onPress={() => setActivePhoto(null)}
                >
                  <Text style={styles.smallBtnText}>Natrag na sve slike</Text>
                </TouchableOpacity>
              </View>
            ) : chatPhotos.length === 0 ? (
              <Text style={styles.emptyText}>
                Još nema poslanih slika u chatu ove grupe.
              </Text>
            ) : (
              <ScrollView contentContainerStyle={styles.gridWrap}>
                {chatPhotos.map((photo) => (
                  <TouchableOpacity
                    key={photo.id}
                    style={styles.gridItem}
                    activeOpacity={0.85}
                    onPress={() => setActivePhoto(photo)}
                  >
                    <Image
                      source={{ uri: photo.uri }}
                      style={styles.gridImage}
                      resizeMode="cover"
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  scroll: {
    padding: 20,
    paddingBottom: 36,
  },
  groupName: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  groupDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  cardTitleNoMargin: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  summaryLine: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 10,
  },
  bold: {
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  memberCardRow: {
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    gap: 6,
  },
  memberTopLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  memberName: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: "700",
  },
  memberBadge: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: "700",
    textAlign: "right",
  },
  memberMetricsLine: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  metricText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  metricValue: {
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  positiveText: {
    color: COLORS.primary,
  },
  negativeText: {
    color: COLORS.danger,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  smallBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  smallBtnText: {
    color: COLORS.textWhite,
    fontWeight: "700",
    fontSize: 13,
  },
  qrActionRow: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  qrActionLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  qrActionText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.primary,
  },
  qrBlock: {
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  mutedHint: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "center",
    marginBottom: 12,
  },
  mutedHintLeft: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  qrBox: {
    width: 148,
    height: 148,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    justifyContent: "center",
    alignItems: "center",
    padding: 12,
  },
  qrTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  qrCode: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    marginTop: 8,
  },
  scanBlock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  scanBtn: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  scanBtnText: {
    color: COLORS.primary,
    fontWeight: "700",
    fontSize: 13,
  },
  mediaFolderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  folderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  folderIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  folderSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  folderRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  twoPreviewRow: {
    flexDirection: "row",
    gap: 6,
  },
  previewThumb: {
    width: 42,
    height: 42,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: "center",
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: "82%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    paddingVertical: 20,
  },
  gridWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingBottom: 20,
  },
  gridItem: {
    width: "31%",
    aspectRatio: 1,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  singlePhotoBox: {
    gap: 12,
    paddingBottom: 16,
  },
  fullPhoto: {
    width: "100%",
    height: 300,
    borderRadius: 12,
    backgroundColor: COLORS.background,
  },
  photoSender: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  backToGridBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textChat,
  },
  headerRightSpacer: {
    width: 34,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderChat,
    gap: 10,
  },
});
