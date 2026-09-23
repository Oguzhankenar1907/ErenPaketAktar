sap.ui.define([
    "sap/m/MessageToast",
    "sap/m/MessageBox"
], function (MessageToast, MessageBox) {
    'use strict';
    return {

        onEtkinlestir: function (oEvent) {
            console.log("### onEtkinlestir TETİKLENDİ ###", oEvent);
            this._callStatusAction("active", "Kayıt başarıyla etkinleştirildi.");
        },

        onEtkinlikKaldir: function (oEvent) {
            console.log("### onEtkinlikKaldir TETİKLENDİ ###", oEvent);
            this._callStatusAction("unActive", "Kaydın etkinliği başarıyla kaldırıldı.");
        },

        _callStatusAction: function (sActionName, sSuccessMsg) {
            var that = this;
            var oExtensionAPI = this.extensionAPI;
            var oView = this.getView ? this.getView() : this.base.getView();
            var oContext = oView.getBindingContext();
            var oModel = oView.getModel();

            if (!oContext) {
                MessageBox.error("Kayıt bilgisi bulunamadı.");
                return;
            }

            // 1. Fiori Launchpad üzerinden aktif kullanıcıyı alıyoruz
            var sUsername = "";
            if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                var oUserInfo = sap.ushell.Container.getUser();
                sUsername = oUserInfo.getFullName() || oUserInfo.getId();
            }

            var sAuthPath = oModel.createKey("/Button", {
                Username: sUsername
            });

            // Fiori Elements standart asenkron çalışma yapısı
            oExtensionAPI.securedExecution(function () {
                return new Promise(function (resolve, reject) {

                    // Yetki sorgusu sırasında ekranı kilitle
                    sap.ui.core.BusyIndicator.show(0);

                    // 2. Yetki Tablosundan Kullanıcıyı Oku
                    oModel.read(sAuthPath, {
                        success: function (oAuthData) {
                            sap.ui.core.BusyIndicator.hide();

                            // 3. Boolean (true/false) yetki kontrolü (Eski "VAR" kontrolü yerine)
                            if (oAuthData.OPAEtkinlestirEtklinligiKaldir === true) {

                                // --- YETKİ ONAYLANDI: ORİJİNAL KOD BAŞLANGICI ---
                                oExtensionAPI.invokeActions(sActionName, [oContext])
                                    .then(function () {
                                        sap.m.MessageToast.show(sSuccessMsg);

                                        var sPaymentbatch = oContext.getProperty("Paymentbatch");
                                        var sLogAction = (sActionName === "active") ? "ETKINLESTIRILDI" : "ETKINLIK_KALDIRILDI";

                                        // Order boş, Batch dolu
                                        that._createUserLog(oModel, sUsername, sLogAction, sPaymentbatch);

                                        resolve();
                                    })
                                    .catch(function (oError) {
                                        MessageBox.error("İşlem sırasında bir backend hatası oluştu. Lütfen tekrar deneyiniz.");
                                        reject(oError);
                                    });
                                // --- ORİJİNAL KOD BİTİŞİ ---

                            } else {
                                // Yetki Yok
                                MessageBox.error("Bu işlemi gerçekleştirmek için gerekli yetkiniz bulunmamaktadır.");
                                reject(new Error("Yetkisiz Erişim: OPAEtkinlestirEtklinligiKaldir"));
                            }
                        },
                        error: function (oError) {
                            sap.ui.core.BusyIndicator.hide();

                            var sErrorMsg = "Yetki kontrolü yapılamadı. Kullanıcı yetki matrisinde tanımlı olmayabilir.";
                            try {
                                var oParsedError = JSON.parse(oError.responseText);
                                sErrorMsg = oParsedError.error.message.value || sErrorMsg;
                            } catch (e) { }

                            MessageBox.error(sErrorMsg);
                            reject(oError);
                        }
                    });
                });
            });
        },
        _createUserLog: function (oModel, sUsername, sLogAction, sPaymentbatch) {
            var finalPaymentOrder = (sPaymentbatch && sPaymentbatch !== "") ? String(sPaymentbatch) : "99999";

            if (!sUsername && sap.ushell && sap.ushell.Container && sap.ushell.Container.getUser) {
                var oUserInfo = sap.ushell.Container.getUser();
                sUsername = oUserInfo.getFullName() || oUserInfo.getId();
            }

            var logPayload = {
                Paymentorder: finalPaymentOrder,
                Username: sUsername || "",
                LogAction: sLogAction
            };

            oModel.create("/UserLog", logPayload, {
                success: function () {
                    console.log("Log iletildi. Order/Batch: " + finalPaymentOrder + " | Aksiyon: " + sLogAction + " | Kullanıcı: " + sUsername);
                },
                error: function (err) {
                    console.error("Log oluşturulamadı:", err);
                }
            });
        },

        /**
         * 2. ODATA BATCH İLE TOPLU LOGLAMA: Paketteki tüm siparişleri tek HTTP isteği ile loglar.
         */
        _logMultipleOrdersWithBatch: function(oModel, sPaymentbatch, sUsername, sLogAction) {
            if (!sPaymentbatch || sPaymentbatch.length === 0) return;

            // OData modeline özel bir Batch grubu tanımlıyoruz
            var sGroupId = "logBatchGroup_" + new Date().getTime();
            oModel.setDeferredGroups([sGroupId]);

            // Her bir sipariş için payload hazırlayıp sıraya (queue) ekliyoruz
            aPaymentOrders.forEach(function (sOrder) {
                var logPayload = {
                    Paymentorder: sOrder,
                    Username: sUsername,
                    LogAction: sLogAction
                };
                oModel.create("/UserLog", logPayload, { groupId: sGroupId });
            });

            // Bekleyen tüm istekleri TEK BİR HTTP isteği olarak Backend'e postalıyoruz
            oModel.submitChanges({
                groupId: sGroupId,
                success: function() {
                    console.log(aPaymentOrders.length + " adet log OData Batch ile başarıyla atıldı.");
                },
                error: function(oError) {
                    console.error("Toplu log atılırken hata oluştu:", oError);
                }
            });
        }

    };
});