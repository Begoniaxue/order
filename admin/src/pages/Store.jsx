import React, { useState, useEffect } from 'react';
import { Form, Input, Button, Card, Switch, InputNumber, message, Row, Col } from 'antd';
import request from '../utils/request';

function Store() {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadStoreInfo();
  }, []);

  const loadStoreInfo = async () => {
    try {
      const response = await request.get('/store');
      form.setFieldsValue(response.data);
    } catch (error) {
      console.error('加载门店信息失败:', error);
    }
  };

  const onFinish = async (values) => {
    setLoading(true);
    try {
      await request.put('/store', values);
      message.success('保存成功');
    } catch (error) {
      console.error('保存失败:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-title">门店设置</div>
      
      <Card>
        <Form
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{
            status: 'open',
            orderConfig: {
              paymentTimeout: 30,
              autoCompleteTime: 1440
            }
          }}
        >
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="门店名称"
                rules={[{ required: true, message: '请输入门店名称' }]}
              >
                <Input placeholder="请输入门店名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="businessHours"
                label="营业时间"
                rules={[{ required: true, message: '请输入营业时间' }]}
              >
                <Input placeholder="例如：10:00 - 22:00" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系电话"
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="营业状态"
                valuePropName="checked"
                getValueFromProps={(props) => props.value === 'open'}
                getValueFromEvent={(checked) => checked ? 'open' : 'closed'}
              >
                <Switch
                  checkedChildren="营业中"
                  unCheckedChildren="已打烊"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="description"
            label="门店简介"
          >
            <Input.TextArea
              rows={4}
              placeholder="请输入门店简介"
            />
          </Form.Item>

          <Form.Item
            name="coverImage"
            label="门店封面图"
          >
            <Input placeholder="请输入封面图URL" />
          </Form.Item>

          <div style={{ marginBottom: 16, fontWeight: 500 }}>订单配置</div>
          
          <Row gutter={24}>
            <Col span={12}>
              <Form.Item
                name={['orderConfig', 'paymentTimeout']}
                label="支付超时时间（分钟）"
                rules={[{ required: true, message: '请输入支付超时时间' }]}
              >
                <InputNumber
                  min={1}
                  style={{ width: '100%' }}
                  placeholder="请输入支付超时时间"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name={['orderConfig', 'autoCompleteTime']}
                label="订单自动完成时间（分钟）"
                rules={[{ required: true, message: '请输入自动完成时间' }]}
              >
                <InputNumber
                  min={1}
                  style={{ width: '100%' }}
                  placeholder="请输入自动完成时间"
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              保存设置
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}

export default Store;
