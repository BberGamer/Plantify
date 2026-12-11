import { componentStyles } from "../../theme/componentStyles";
import { radius } from "../../theme";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { ActivityIndicator, Button, Text } from "react-native-paper";
import { CameraView } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, spacing, typography } from "../../theme";

// Mục đích: Hiển thị camera và lựa chọn lấy ảnh.
// Cách chạy: Dựa vào props quyền/trạng thái để render camera, hướng dẫn và nút thao tác.
export default function DiagnosisCapture({
  cameraRef,
  showCamera,
  permission,
  cameraError,
  busy,
  canCapture,
  onCameraReady,
  onCameraError,
  onEnableCamera,
  onRetryCamera,
  onCapture,
  onPickPhoto,
  modeSelector,
  fullScreen = false,
  header,
  hint,
  messages,
}) {
  return (
    <View style={[styles.card, fullScreen && styles.fullScreen]}>
      <LinearGradient
        colors={["#203D32", "#10231D"]}
        style={fullScreen ? styles.fullPreview : styles.preview}
      >
        {showCamera && (
          <CameraView
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            mode="picture"
            onCameraReady={onCameraReady}
            onMountError={onCameraError}
          />
        )}
        {header}
        <View style={fullScreen ? styles.fullFrame : styles.frame} pointerEvents="none">
          {[styles.topLeft, styles.topRight, styles.bottomLeft, styles.bottomRight].map(
            (position, index) => (
              <View
                key={index}
                style={[styles.corner, position, fullScreen && styles.fullCorner]}
              />
            ),
          )}
          {!showCamera && (
            <View style={styles.leafHalo}>
              <Ionicons name="leaf-outline" size={fullScreen ? 48 : 70} color="#ABD6BB" />
            </View>
          )}
        </View>
        {!showCamera && (
          <View style={[styles.permission, fullScreen && styles.fullPermission]}>
            <Text style={styles.permissionText}>
              {Platform.OS === "web"
                ? "Chọn ảnh từ thiết bị để tiếp tục."
                : cameraError || "Cho phép camera để chụp ảnh lá cây."}
            </Text>
            {Platform.OS !== "web" && (
              <Button
                style={componentStyles.buttonShape}
                contentStyle={componentStyles.button}
                mode="contained"
                disabled={busy}
                onPress={cameraError ? onRetryCamera : onEnableCamera}
              >
                {cameraError
                  ? "Thử lại"
                  : permission && !permission.granted && !permission.canAskAgain
                    ? "Mở cài đặt"
                    : "Bật camera"}
              </Button>
            )}
          </View>
        )}
        {!!hint && (
          <View style={styles.hint}>
            <Ionicons name="bulb-outline" size={20} color={colors.white} />
            <Text style={styles.hintText}>{hint}</Text>
          </View>
        )}
      </LinearGradient>
      {messages}
      {modeSelector}
      <View style={[styles.controls, fullScreen && styles.fullControls]}>
        <Pressable
          disabled={busy}
          onPress={onPickPhoto}
          accessibilityRole="button"
          accessibilityLabel="Chọn ảnh từ album"
          accessibilityState={{ disabled: busy }}
          style={styles.control}
        >
          <View style={[styles.albumIcon, fullScreen && styles.fullAlbumIcon]}>
            <Ionicons
              name="images-outline"
              size={25}
              color={fullScreen ? colors.white : colors.primaryLight}
            />
          </View>
          {!fullScreen && <Text style={styles.controlLabel}>Album ảnh</Text>}
        </Pressable>
        <Pressable
          disabled={!canCapture}
          onPress={onCapture}
          accessibilityRole="button"
          accessibilityLabel="Chụp ảnh"
          accessibilityState={{ disabled: !canCapture }}
          style={styles.control}
        >
          {fullScreen ? (
            <View style={[styles.fullShutterRing, !canCapture && !busy && styles.disabledShutter]}>
              <View style={styles.fullShutter}>
                {busy && <ActivityIndicator color={colors.white} />}
              </View>
            </View>
          ) : (
            <View style={styles.shutterRing}>
              <LinearGradient
                colors={["#42B986", colors.primaryLight]}
                style={styles.shutter}
              >
                {busy ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Ionicons name="camera" size={28} color={colors.white} />
                )}
              </LinearGradient>
            </View>
          )}
          {!fullScreen && <Text style={styles.shutterLabel}>Chụp ảnh</Text>}
        </Pressable>
        <View style={styles.control} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    overflow: "hidden",
    backgroundColor: "#17221E",
  },
  fullScreen: {
    flex: 1,
    borderRadius: 0,
    backgroundColor: "#222723",
  },
  fullPreview: {
    flex: 1,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  fullFrame: {
    position: "absolute",
    top: "17%",
    bottom: "27%",
    width: "86%",
    maxWidth: 520,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  fullCorner: {
    width: 30,
    height: 30,
    borderColor: "#FFFFFFE6",
    borderRadius: 0,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  fullPermission: {
    alignSelf: "center",
    marginTop: 0,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    maxWidth: "82%",
    borderRadius: radius.md,
    backgroundColor: "#00000080",
  },
  hint: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: "#00000070",
  },
  hintText: {
    flexShrink: 1,
    color: colors.white,
    textAlign: "center",
  },
  preview: {
    alignItems: "center",
    padding: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  permission: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.md,
  },
  permissionText: {
    ...typography.caption,
    color: colors.white,
    textAlign: "center",
  },
  frame: {
    width: "100%",
    maxWidth: 400,
    aspectRatio: 0.8,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: "#FFFFFF03",
  },
  corner: {
    position: "absolute",
    width: 32,
    height: 32,
    borderColor: "#8CD5A9",
  },
  topLeft: {
    top: 0,
    left: 0,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 18,
  },
  topRight: {
    top: 0,
    right: 0,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 18,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 18,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 18,
  },
  leafHalo: {
    width: "60%",
    aspectRatio: 1,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#8CD5A90D",
    borderWidth: 1,
    borderColor: "#8CD5A91A",
  },
  controls: {
    padding: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#17221E",
  },
  fullControls: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingVertical: spacing.lg,
    backgroundColor: "transparent",
  },
  control: {
    flex: 1,
    alignItems: "center",
    gap: spacing.sm,
  },
  albumIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2B3933",
    borderWidth: 1,
    borderColor: "#44534D",
  },
  fullAlbumIcon: {
    width: 52,
    height: 52,
    backgroundColor: "#3A403C",
    borderWidth: 0,
  },
  fullShutterRing: {
    padding: 4,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: "#57BC86",
  },
  fullShutter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#57BC86",
  },
  disabledShutter: {
    opacity: 0.45,
  },
  shutterRing: {
    padding: 4,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: "#A8DCC0",
  },
  shutter: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
  },
  controlLabel: {
    ...typography.caption,
    color: colors.white,
  },
  shutterLabel: {
    ...typography.caption,
    color: colors.white,
    fontWeight: "700",
  },
});
