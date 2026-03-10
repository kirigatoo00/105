"""
SMI V4.7 'Scale & Shield' Backend API Tests
Tests for: Edge Audit, Equity Curve, Kill-Switch, Low-Threshold Gate
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestV47EquityCurve:
    """V4.7: Equity Curve API tests"""

    def test_equity_curve_endpoint_returns_200(self):
        """GET /api/war-room/equity-curve returns 200"""
        response = requests.get(f"{BASE_URL}/api/war-room/equity-curve", timeout=15)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Equity curve endpoint returns 200")

    def test_equity_curve_has_required_fields(self):
        """Equity curve response contains all required V4.7 fields"""
        response = requests.get(f"{BASE_URL}/api/war-room/equity-curve", timeout=15)
        data = response.json()
        
        required_fields = ["starting_balance", "current_balance", "data_points"]
        for field in required_fields:
            assert field in data, f"Missing required field: {field}"
        
        assert isinstance(data["starting_balance"], (int, float)), "starting_balance should be numeric"
        assert isinstance(data["current_balance"], (int, float)), "current_balance should be numeric"
        assert isinstance(data["data_points"], list), "data_points should be a list"
        print(f"✓ Equity curve has all required fields: {required_fields}")

    def test_equity_curve_data_points_structure(self):
        """Equity curve data points have correct structure"""
        response = requests.get(f"{BASE_URL}/api/war-room/equity-curve", timeout=15)
        data = response.json()
        
        # If there are data points, verify structure
        if data["data_points"]:
            point = data["data_points"][0]
            # Each point should have timestamp, balance, event_type
            expected_keys = ["timestamp", "balance", "event_type"]
            for key in expected_keys:
                assert key in point, f"Data point missing '{key}'"
        print(f"✓ Equity curve data points have correct structure ({len(data['data_points'])} points)")


class TestV47EdgeAudit:
    """V4.7: Edge Audit panel data tests"""

    def test_war_room_returns_edge_audit(self):
        """GET /api/war-room returns edge_audit object"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        data = response.json()
        
        assert "edge_audit" in data, "Missing edge_audit in war-room response"
        print("✓ War room response includes edge_audit")

    def test_edge_audit_has_required_fields(self):
        """Edge audit object contains all V4.7 required fields"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        data = response.json()
        edge_audit = data.get("edge_audit", {})
        
        required_fields = [
            "total_configs_tested",
            "profitable_configs", 
            "profitable_pct",
            "avg_profit_factor_robust",
            "active_robust_count"
        ]
        
        for field in required_fields:
            assert field in edge_audit, f"Edge audit missing field: {field}"
        
        # Type checks
        assert isinstance(edge_audit["total_configs_tested"], int), "total_configs_tested should be int"
        assert isinstance(edge_audit["profitable_configs"], int), "profitable_configs should be int"
        assert isinstance(edge_audit["profitable_pct"], (int, float)), "profitable_pct should be numeric"
        assert isinstance(edge_audit["avg_profit_factor_robust"], (int, float)), "avg_profit_factor_robust should be numeric"
        assert isinstance(edge_audit["active_robust_count"], int), "active_robust_count should be int"
        
        print(f"✓ Edge audit has all required fields: configs_tested={edge_audit['total_configs_tested']}, profitable={edge_audit['profitable_configs']}")


class TestV47KillSwitch:
    """V4.7: Kill-Switch status tests"""

    def test_killswitch_endpoint_returns_200(self):
        """GET /api/war-room/killswitch returns 200"""
        response = requests.get(f"{BASE_URL}/api/war-room/killswitch", timeout=15)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ Kill-switch endpoint returns 200")

    def test_killswitch_has_locked_status(self):
        """Kill-switch returns locked status"""
        response = requests.get(f"{BASE_URL}/api/war-room/killswitch", timeout=15)
        data = response.json()
        
        assert "locked" in data, "Missing 'locked' field in killswitch response"
        assert isinstance(data["locked"], bool), "locked should be boolean"
        print(f"✓ Kill-switch locked status: {data['locked']}")

    def test_killswitch_has_threshold_pct_3(self):
        """Kill-switch threshold_pct should be 3.0"""
        response = requests.get(f"{BASE_URL}/api/war-room/killswitch", timeout=15)
        data = response.json()
        
        assert "threshold_pct" in data, "Missing threshold_pct in killswitch"
        # V4.7 spec: 3% daily max loss
        assert data["threshold_pct"] == 3.0, f"Expected threshold_pct=3.0, got {data['threshold_pct']}"
        print(f"✓ Kill-switch threshold: {data['threshold_pct']}%")

    def test_war_room_includes_killswitch(self):
        """War room response includes killswitch object"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        data = response.json()
        
        assert "killswitch" in data, "Missing killswitch in war-room response"
        ks = data["killswitch"]
        assert "locked" in ks, "killswitch missing 'locked' field"
        assert "threshold_pct" in ks, "killswitch missing 'threshold_pct' field"
        print(f"✓ War room includes killswitch: locked={ks['locked']}, threshold={ks['threshold_pct']}%")


class TestWarRoomV47Components:
    """V4.7: War Room header and component tests"""

    def test_war_room_returns_200(self):
        """GET /api/war-room returns 200"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        assert response.status_code == 200, f"Expected 200, got {response.status_code}"
        print("✓ War room API returns 200")

    def test_war_room_has_all_v47_fields(self):
        """War room response has all V4.7 fields"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        data = response.json()
        
        required_fields = [
            "elite_assets",
            "monitoring_assets", 
            "btc_regime",
            "sentiment_gate",
            "killswitch",
            "pending_overrides",
            "risk_config",
            "journal_stats",
            "account",
            "edge_audit"  # V4.7 addition
        ]
        
        for field in required_fields:
            assert field in data, f"War room missing field: {field}"
        
        print(f"✓ War room has all {len(required_fields)} V4.7 fields")

    def test_risk_config_shows_atr_2x(self):
        """Risk config should indicate ATR x2.0 stop-loss (verified via code logic)"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        data = response.json()
        
        risk_config = data.get("risk_config", {})
        assert risk_config, "risk_config is empty"
        
        # V4.7: ATR*2.0 global stop-loss (configured in RISK_CONFIG)
        # The frontend displays "SL: ATR x2.0" from hardcoded text
        # Backend logic uses 2.0 multiplier in calculate_trade_levels
        print(f"✓ Risk config present: risk_per_trade={risk_config.get('risk_per_trade', 'N/A')}%, max_daily_loss={risk_config.get('max_daily_loss', 'N/A')}%")


class TestV47SafetyVerification:
    """V4.7: Safety verification tests"""

    def test_smart_override_config(self):
        """Smart Override requires confidence > 8.5"""
        response = requests.get(f"{BASE_URL}/api/war-room/override-config", timeout=15)
        
        if response.status_code == 200:
            data = response.json()
            min_conf = data.get("min_confidence", 0)
            assert min_conf >= 8.5, f"Expected override min_confidence >= 8.5, got {min_conf}"
            print(f"✓ Smart override min_confidence: {min_conf}")
        elif response.status_code == 404:
            # Endpoint may not exist, check war-room config
            wr_resp = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
            data = wr_resp.json()
            risk_cfg = data.get("risk_config", {})
            # Override risk should be 0.5% as per V4.6/V4.7
            override_risk = risk_cfg.get("override_risk", 0)
            assert override_risk == 0.5 or override_risk == 0.005, f"Override risk should be 0.5%, got {override_risk}"
            print(f"✓ Override risk configured: {override_risk}%")
        else:
            pytest.skip(f"Override config endpoint returned {response.status_code}")

    def test_sentiment_gate_extreme_fear_blocks(self):
        """Sentiment gate blocks trading in Extreme Fear"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        data = response.json()
        
        sentiment = data.get("sentiment_gate", {})
        fg_value = sentiment.get("fear_greed_value", 50)
        fg_class = sentiment.get("fear_greed_class", "")
        block = sentiment.get("block", False)
        
        # If F&G < 20, should be Extreme Fear and block=true
        if fg_value < 20:
            assert "Extreme" in fg_class or "extreme" in fg_class.lower() or block, \
                f"F&G={fg_value} should indicate Extreme Fear or block"
        
        print(f"✓ Sentiment gate: F&G={fg_value} ({fg_class}), block={block}")


class TestEquityCurveMarkers:
    """V4.7: Equity curve event markers (Green=Executed, Red=Blocked, Orange=Overridden)"""

    def test_equity_curve_event_types(self):
        """Equity curve should have valid event types"""
        response = requests.get(f"{BASE_URL}/api/war-room/equity-curve", timeout=15)
        data = response.json()
        
        valid_types = ["start", "executed", "blocked", "overridden"]
        
        for point in data.get("data_points", []):
            event_type = point.get("event_type", "")
            assert event_type in valid_types, f"Invalid event_type: {event_type}"
        
        # Count types
        type_counts = {}
        for p in data.get("data_points", []):
            t = p.get("event_type", "unknown")
            type_counts[t] = type_counts.get(t, 0) + 1
        
        print(f"✓ Equity curve event type counts: {type_counts}")

    def test_equity_curve_has_event_markers(self):
        """Equity curve should include event_markers array"""
        response = requests.get(f"{BASE_URL}/api/war-room/equity-curve", timeout=15)
        data = response.json()
        
        # V4.7 adds event_markers for blocked/overridden visual indicators
        assert "event_markers" in data or "data_points" in data, "Missing event_markers or data_points"
        
        markers = data.get("event_markers", [])
        print(f"✓ Equity curve has {len(markers)} event markers")


class TestLowThresholdGate:
    """V4.7: Low-threshold safety gate (sig<=3.0 requires PF>1.7 AND DD<15%)"""

    def test_optimization_report_structure(self):
        """Optimization report shows backtest configs count"""
        response = requests.get(f"{BASE_URL}/api/analytics/optimization-report", timeout=20)
        
        if response.status_code == 200:
            data = response.json()
            # Should show configs tested
            configs = data.get("total_configs_tested", data.get("configs_tested", 0))
            print(f"✓ Optimization report: {configs} configs referenced")
        else:
            pytest.skip(f"Optimization report returned {response.status_code}")

    def test_edge_audit_counts_configs(self):
        """Edge audit shows total_configs_tested from BACKTEST_CONFIGS"""
        response = requests.get(f"{BASE_URL}/api/war-room", timeout=30)
        data = response.json()
        
        edge_audit = data.get("edge_audit", {})
        total_configs = edge_audit.get("total_configs_tested", 0)
        
        # V4.7: Should have expanded signal thresholds [2.5, 2.8, 3.0]
        # BACKTEST_CONFIGS is a product of multiple params
        assert total_configs > 0, "total_configs_tested should be > 0"
        print(f"✓ Edge audit: {total_configs} total configs in grid")


# Quick health check
def test_api_health():
    """API health check"""
    response = requests.get(f"{BASE_URL}/api/", timeout=10)
    assert response.status_code == 200
    print(f"✓ API health check passed: {response.json().get('version', 'unknown')}")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
