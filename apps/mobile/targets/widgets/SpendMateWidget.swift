import SwiftUI
import WidgetKit

/// SpendMate, as a home-screen widget ("Cài đặt widget"'s three styles): the white card with the
/// orange cat, drawn from the snapshot's `widget` section — every number and word was decided by
/// the app, in its language. Before the month is set up there is no `widget` section, and the
/// widget asks to open SpendMate like the others. Tapping it opens Cài đặt widget; the Nhanh
/// style's button opens Thêm chi tiêu directly.
struct SpendMateWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "SpendMate", provider: SurfaceTimelineProvider()) { entry in
      SpendMateView(entry: entry)
    }
    .configurationDisplayName(Text("SpendMate"))
    .description(Text("Hôm nay, tháng này, thêm nhanh — chi tiêu của bạn trên màn hình chính."))
    .supportedFamilies([.systemMedium])
    .contentMarginsDisabled()
  }
}

private enum SpendMateColors {
  static let card = Color(red: 1.0, green: 1.0, blue: 1.0)
  static let ink = Color(red: 0.17, green: 0.11, blue: 0.03)
  static let muted = Color(red: 0.54, green: 0.48, blue: 0.37)
  static let amber = Color(red: 0.87, green: 0.54, blue: 0.04)
  static let amberSoft = Color(red: 0.99, green: 0.95, blue: 0.88)
  static let coin = Color(red: 0.96, green: 0.74, blue: 0.38)
  static let line = Color(red: 0.89, green: 0.84, blue: 0.75)
  static let track = Color(red: 0.93, green: 0.90, blue: 0.84)
}

/// The orange cat hugging its coin, drawn from shapes: round head, upright ears, open eyes
/// and a smile. The coin overlaps the head's lower right, as on the home screen.
struct SpendMateCat: View {
  let size: CGFloat

  var body: some View {
    ZStack(alignment: .bottomTrailing) {
      ZStack {
        // Ears.
        Path { path in
          path.move(to: CGPoint(x: size * 0.16, y: size * 0.30))
          path.addLine(to: CGPoint(x: size * 0.22, y: size * 0.02))
          path.addLine(to: CGPoint(x: size * 0.42, y: size * 0.24))
          path.closeSubpath()
        }
        .fill(SpendMateColors.amber)
        Path { path in
          path.move(to: CGPoint(x: size * 0.84, y: size * 0.30))
          path.addLine(to: CGPoint(x: size * 0.78, y: size * 0.02))
          path.addLine(to: CGPoint(x: size * 0.58, y: size * 0.24))
          path.closeSubpath()
        }
        .fill(SpendMateColors.amber)
        // Head.
        Circle()
          .fill(SpendMateColors.amber)
          .frame(width: size * 0.78, height: size * 0.78)
        // Open eyes.
        Circle()
          .fill(Color(red: 0.23, green: 0.14, blue: 0.02))
          .frame(width: size * 0.10, height: size * 0.10)
          .offset(x: -size * 0.14, y: -size * 0.06)
        Circle()
          .fill(Color(red: 0.23, green: 0.14, blue: 0.02))
          .frame(width: size * 0.10, height: size * 0.10)
          .offset(x: size * 0.14, y: -size * 0.06)
        // Smile.
        Path { path in
          path.move(to: CGPoint(x: -size * 0.09, y: size * 0.10))
          path.addQuadCurve(
            to: CGPoint(x: size * 0.09, y: size * 0.10),
            control: CGPoint(x: 0, y: size * 0.20))
        }
        .stroke(Color(red: 0.54, green: 0.35, blue: 0.07), lineWidth: size * 0.035)
      }
      .frame(width: size, height: size)
      // The coin.
      ZStack {
        Circle()
          .fill(SpendMateColors.coin)
          .frame(width: size * 0.42, height: size * 0.42)
        Text("đ")
          .font(.system(size: size * 0.24, weight: .black))
          .foregroundStyle(Color(red: 0.55, green: 0.36, blue: 0.05))
      }
      .offset(x: size * 0.06, y: size * 0.06)
    }
    .frame(width: size, height: size)
  }
}

struct SpendMateView: View {
  let entry: SurfaceEntry

  var body: some View {
    Group {
      if let widget = entry.snapshot?.widget {
        SpendMateCard(widget: widget, entry: entry)
      } else {
        SetUpView(entry: entry)
      }
    }
    .widgetURL(entry.link(entry.snapshot?.links?.widgetSettings ?? "/app"))
  }
}

private struct SpendMateCard: View {
  let widget: SurfaceSnapshot.SpendMateWidget
  let entry: SurfaceEntry

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack(alignment: .top, spacing: 12) {
        VStack(alignment: .leading, spacing: 4) {
          Text(widget.style == "today" ? widget.todayLabel : widget.style == "month" ? widget.monthLabel : widget.quickLabel.uppercased())
            .font(.system(size: 11, weight: .heavy))
            .tracking(0.4)
            .foregroundStyle(SpendMateColors.muted)
            .lineLimit(1)
          if widget.style != "quick" {
            HStack(alignment: .center, spacing: 8) {
              Text(widget.style == "today" ? widget.todayTotalText : widget.monthTotalText)
                .font(.system(size: 30, weight: .black))
                .foregroundStyle(SpendMateColors.ink)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
              if widget.style == "month" {
                Text(widget.monthTotalShort)
                  .font(.system(size: 11.5, weight: .heavy))
                  .foregroundStyle(SpendMateColors.amber)
                  .padding(.horizontal, 8)
                  .padding(.vertical, 3)
                  .background(SpendMateColors.amberSoft)
                  .clipShape(Capsule())
              }
            }
          }
        }
        Spacer(minLength: 0)
        SpendMateCat(size: widget.style == "today" ? 64 : 44)
      }
      if widget.style == "today" {
        Text(widget.todaySub)
          .font(.system(size: 12.5, weight: .semibold))
          .foregroundStyle(SpendMateColors.muted)
          .lineLimit(1)
      } else if widget.style == "month" {
        Text(widget.monthSub)
          .font(.system(size: 12.5, weight: .semibold))
          .foregroundStyle(SpendMateColors.muted)
          .lineLimit(1)
        if let fraction = widget.monthUsedFraction, let used = widget.monthUsedLabel {
          VStack(alignment: .leading, spacing: 5) {
            GeometryReader { proxy in
              ZStack(alignment: .leading) {
                Capsule().fill(SpendMateColors.track)
                Capsule()
                  .fill(SpendMateColors.amber)
                  .frame(width: max(0, proxy.size.width * CGFloat(fraction)))
              }
            }
            .frame(height: 8)
            HStack {
              Text(used)
                .font(.system(size: 11.5, weight: .semibold))
                .foregroundStyle(SpendMateColors.muted)
              Spacer()
              if let limit = widget.monthLimitText {
                Text(limit)
                  .font(.system(size: 11.5, weight: .semibold))
                  .foregroundStyle(SpendMateColors.muted)
              }
            }
          }
        }
      } else if widget.style == "quick" {
        if let add = entry.link(entry.snapshot?.links?.add ?? "/app/quick-add") {
          Link(destination: add) {
            Text(widget.quickAddLabel)
              .font(.system(size: 16, weight: .heavy))
              .foregroundStyle(.white)
              .frame(maxWidth: .infinity)
              .frame(height: 52)
              .background(SpendMateColors.amber)
              .clipShape(RoundedRectangle(cornerRadius: 16))
          }
        }
        if let label = widget.quickRemainingLabel, let remaining = widget.quickRemainingText {
          HStack {
            Text(label)
              .font(.system(size: 12.5, weight: .semibold))
              .foregroundStyle(SpendMateColors.muted)
            Spacer()
            Text(remaining)
              .font(.system(size: 13, weight: .heavy))
              .foregroundStyle(SpendMateColors.ink)
          }
        }
        if let fraction = widget.quickUsedFraction, let used = widget.quickUsedLabel {
          VStack(alignment: .leading, spacing: 5) {
            GeometryReader { proxy in
              ZStack(alignment: .leading) {
                Capsule().fill(SpendMateColors.track)
                Capsule()
                  .fill(SpendMateColors.amber)
                  .frame(width: max(0, proxy.size.width * CGFloat(fraction)))
              }
            }
            .frame(height: 8)
            HStack {
              Text(used)
                .font(.system(size: 11.5, weight: .semibold))
                .foregroundStyle(SpendMateColors.muted)
              Spacer()
              Text("\(Int(fraction * 100))%")
                .font(.system(size: 11.5, weight: .semibold))
                .foregroundStyle(SpendMateColors.muted)
            }
          }
        }
      }
      Spacer(minLength: 0)
      Divider()
        .overlay(SpendMateColors.line)
        .padding(.top, 2)
      HStack {
        if widget.style == "month" {
          Text(widget.avgPerDayLabel)
            .font(.system(size: 12.5, weight: .semibold))
            .foregroundStyle(SpendMateColors.muted)
        } else {
          Text(widget.monthFooterLabel)
            .font(.system(size: 12, weight: .semibold))
            .foregroundStyle(SpendMateColors.muted)
          Spacer()
          Text(widget.monthTotalText)
            .font(.system(size: 13, weight: .heavy))
            .foregroundStyle(SpendMateColors.ink)
        }
      }
    }
    .padding(16)
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
    .containerBackground(for: .widget) { SpendMateColors.card }
  }
}
